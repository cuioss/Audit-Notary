/*
 * Copyright © 2026-present Oliver Wolff
 *
 * SPDX-License-Identifier: FSL-1.1-ALv2
 *
 * Licensed under the Functional Source License, Version 1.1, ALv2 Future License
 * (the "License"); you may not use this file except in compliance with the License.
 * The License is in the file LICENSE.md at the root of this repository and at
 * https://github.com/cuioss/Audit-Notary/blob/main/LICENSE.md.
 */
package de.cuioss.notary.audit.service;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpsConfigurator;
import com.sun.net.httpserver.HttpsServer;
import org.eclipse.jgit.lib.Repository;
import org.eclipse.jgit.storage.file.FileRepositoryBuilder;
import org.eclipse.jgit.transport.PacketLineOut;
import org.eclipse.jgit.transport.ReceivePack;
import org.eclipse.jgit.transport.RefAdvertiser.PacketLineOutRefAdvertiser;
import org.eclipse.jgit.transport.UploadPack;

import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.zip.GZIPInputStream;

/**
 * A Git server on the loopback address that serves one bare repository over HTTPS and asks for HTTP Basic
 * authentication (RFC 7617), made of the HTTPS server of the JDK and the server side of JGit, with the requests of Git's
 * smart HTTP protocol (https://git-scm.com/docs/http-protocol). The JVM trusts its certificate until it is closed: the
 * system properties of the trust store ({@code javax.net.ssl.trustStore}, its password and its type) name a store that
 * holds it, as an operator does for a certificate authority of their own. The Git library trusts that store and no
 * default of the process.
 */
final class HttpsRemote implements AutoCloseable {

    private static final String UPLOAD = "git-upload-pack";
    private static final String RECEIVE = "git-receive-pack";
    private static final String ALIAS = "localhost";
    private static final String STORE_TYPE = "PKCS12";
    private static final char[] STORE_PASSWORD = "changeit".toCharArray();

    private final Path repository;
    private final String accepted;
    private final HttpsServer server;
    private final Map<String, Optional<String>> previous = new HashMap<>();
    private final List<String> services = new CopyOnWriteArrayList<>();
    private final List<String> refused = new CopyOnWriteArrayList<>();

    /**
     * @param repository the bare repository
     * @param account    the accepted {@code <user name>:<password>}
     * @param directory  a directory for the key store
     */
    HttpsRemote(Path repository, String account, Path directory)
            throws IOException, GeneralSecurityException, InterruptedException {
        this.repository = repository;
        this.accepted = "Basic " + Base64.getEncoder().encodeToString(account.getBytes(StandardCharsets.UTF_8));
        var keys = keys(directory.resolve("https-remote.p12"));
        var trusted = trusted(keys, directory.resolve("https-remote-trusted.p12"));
        server = HttpsServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.setHttpsConfigurator(new HttpsConfigurator(context(keys)));
        server.createContext("/", this::handle);
        server.start();
        trust(trusted);
    }

    private static Path trusted(KeyStore keys, Path store) throws IOException, GeneralSecurityException {
        var trusted = KeyStore.getInstance(STORE_TYPE);
        trusted.load(null, null);
        trusted.setCertificateEntry(ALIAS, keys.getCertificate(ALIAS));
        try (var output = Files.newOutputStream(store)) {
            trusted.store(output, STORE_PASSWORD);
        }
        return store;
    }

    /**
     * Names the trust store with the certificate of the server alone. The properties are those of the JSSE Reference Guide,
     * section "Customizing the Default Keystores and Truststores, Store Types, and Store Passwords"
     * (https://docs.oracle.com/en/java/javase/25/security/java-secure-socket-extension-jsse-reference-guide.html).
     */
    private void trust(Path store) {
        property("javax.net.ssl.trustStore", store.toString());
        property("javax.net.ssl.trustStorePassword", new String(STORE_PASSWORD));
        property("javax.net.ssl.trustStoreType", STORE_TYPE);
    }

    private void property(String name, String value) {
        previous.put(name, Optional.ofNullable(System.setProperty(name, value)));
    }

    private static KeyStore keys(Path store) throws IOException, GeneralSecurityException, InterruptedException {
        // keytool -genkeypair makes a key pair with a self-signed certificate
        // (https://docs.oracle.com/en/java/javase/25/docs/specs/man/keytool.html).
        var keytool = new ProcessBuilder(Path.of(System.getProperty("java.home"), "bin", "keytool").toString(),
                "-genkeypair", "-alias", ALIAS, "-keyalg", "EC", "-dname", "CN=localhost", "-ext",
                "SAN=dns:localhost", "-storetype", STORE_TYPE, "-keystore", store.toString(), "-storepass",
                new String(STORE_PASSWORD)).redirectErrorStream(true).start();
        var output = new String(keytool.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        if (keytool.waitFor() != 0) {
            throw new IllegalStateException(output);
        }
        var keys = KeyStore.getInstance(STORE_TYPE);
        try (var input = Files.newInputStream(store)) {
            keys.load(input, STORE_PASSWORD);
        }
        return keys;
    }

    private static SSLContext context(KeyStore keys) throws GeneralSecurityException {
        var own = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        own.init(keys, STORE_PASSWORD);
        var context = SSLContext.getInstance("TLS");
        context.init(own.getKeyManagers(), null, null);
        return context;
    }

    /** @return the URL of the repository */
    String url() {
        return "https://localhost:" + server.getAddress().getPort() + "/samm.git";
    }

    /** @return the Git services that were run for a request with the accepted credential, in order */
    List<String> services() {
        return List.copyOf(services);
    }

    /** @return the {@code Authorization} headers that were refused, {@code none} for a request without one */
    List<String> refused() {
        return List.copyOf(refused);
    }

    private void handle(HttpExchange exchange) throws IOException {
        try (exchange) {
            var header = exchange.getRequestHeaders().getFirst("Authorization");
            if (!accepted.equals(header)) {
                refused.add(header == null ? "none" : header);
                exchange.getRequestBody().readAllBytes();
                exchange.getResponseHeaders().set("WWW-Authenticate", "Basic realm=\"git\"");
                exchange.sendResponseHeaders(401, -1);
                return;
            }
            answer(exchange);
        }
    }

    private void answer(HttpExchange exchange) throws IOException {
        try (var served = new FileRepositoryBuilder().setGitDir(repository.toFile()).setMustExist(true).build()) {
            var uri = exchange.getRequestURI();
            var service = String.valueOf(uri).contains(RECEIVE) ? RECEIVE : UPLOAD;
            if (uri.getPath().endsWith("/info/refs")) {
                advertise(exchange, served, service);
            } else {
                services.add(service);
                serve(exchange, served, service);
            }
        }
    }

    private static void advertise(HttpExchange exchange, Repository served, String service) throws IOException {
        exchange.getResponseHeaders().set("Content-Type", "application/x-" + service + "-advertisement");
        exchange.sendResponseHeaders(200, 0);
        var lines = new PacketLineOut(exchange.getResponseBody());
        lines.writeString("# service=" + service + "\n");
        lines.end();
        var advertiser = new PacketLineOutRefAdvertiser(lines);
        if (RECEIVE.equals(service)) {
            new ReceivePack(served).sendAdvertisedRefs(advertiser);
        } else {
            var upload = new UploadPack(served);
            upload.setBiDirectionalPipe(false);
            upload.sendAdvertisedRefs(advertiser);
        }
    }

    private static void serve(HttpExchange exchange, Repository served, String service) throws IOException {
        var body = exchange.getRequestBody();
        var input = "gzip".equals(exchange.getRequestHeaders().getFirst("Content-Encoding"))
                ? new GZIPInputStream(body) : body;
        exchange.getResponseHeaders().set("Content-Type", "application/x-" + service + "-result");
        exchange.sendResponseHeaders(200, 0);
        if (RECEIVE.equals(service)) {
            var receive = new ReceivePack(served);
            receive.setBiDirectionalPipe(false);
            receive.receive(input, exchange.getResponseBody(), null);
        } else {
            var upload = new UploadPack(served);
            upload.setBiDirectionalPipe(false);
            upload.upload(input, exchange.getResponseBody(), null);
        }
    }

    @Override
    public void close() {
        previous.forEach((name, value) -> value.ifPresentOrElse(found -> System.setProperty(name, found),
                () -> System.clearProperty(name)));
        server.stop(0);
    }
}
