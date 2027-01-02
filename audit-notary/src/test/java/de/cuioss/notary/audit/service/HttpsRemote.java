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

import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSocketFactory;
import javax.net.ssl.TrustManagerFactory;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.zip.GZIPInputStream;

/**
 * A Git server on the loopback address that serves one bare repository over HTTPS and asks for HTTP Basic
 * authentication (RFC 7617), made of the HTTPS server of the JDK and the server side of JGit, with the requests of Git's
 * smart HTTP protocol (https://git-scm.com/docs/http-protocol). The JVM trusts its certificate until it is closed: JGit
 * leaves the choice to the default socket factory of {@link HttpsURLConnection}, a static setting
 * ({@link HttpsURLConnection#setDefaultSSLSocketFactory}).
 */
final class HttpsRemote implements AutoCloseable {

    private static final String UPLOAD = "git-upload-pack";
    private static final String RECEIVE = "git-receive-pack";
    private static final char[] STORE_PASSWORD = "changeit".toCharArray();

    private final Path repository;
    private final String accepted;
    private final HttpsServer server;
    private final SSLSocketFactory previous;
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
        var context = context(directory.resolve("https-remote.p12"));
        server = HttpsServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.setHttpsConfigurator(new HttpsConfigurator(context));
        server.createContext("/", this::handle);
        server.start();
        previous = HttpsURLConnection.getDefaultSSLSocketFactory();
        HttpsURLConnection.setDefaultSSLSocketFactory(context.getSocketFactory());
    }

    private static SSLContext context(Path store) throws IOException, GeneralSecurityException, InterruptedException {
        // keytool -genkeypair makes a key pair with a self-signed certificate
        // (https://docs.oracle.com/en/java/javase/25/docs/specs/man/keytool.html).
        var keytool = new ProcessBuilder(Path.of(System.getProperty("java.home"), "bin", "keytool").toString(),
                "-genkeypair", "-alias", "localhost", "-keyalg", "EC", "-dname", "CN=localhost", "-ext",
                "SAN=dns:localhost", "-storetype", "PKCS12", "-keystore", store.toString(), "-storepass",
                new String(STORE_PASSWORD)).redirectErrorStream(true).start();
        var output = new String(keytool.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        if (keytool.waitFor() != 0) {
            throw new IllegalStateException(output);
        }
        var keys = KeyStore.getInstance("PKCS12");
        try (var input = Files.newInputStream(store)) {
            keys.load(input, STORE_PASSWORD);
        }
        var own = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        own.init(keys, STORE_PASSWORD);
        var trusted = KeyStore.getInstance("PKCS12");
        trusted.load(null, null);
        trusted.setCertificateEntry("localhost", keys.getCertificate("localhost"));
        var trust = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
        trust.init(trusted);
        var context = SSLContext.getInstance("TLS");
        context.init(own.getKeyManagers(), trust.getTrustManagers(), null);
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
        HttpsURLConnection.setDefaultSSLSocketFactory(previous);
        server.stop(0);
    }
}
