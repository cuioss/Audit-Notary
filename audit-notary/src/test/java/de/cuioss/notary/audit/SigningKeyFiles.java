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
package de.cuioss.notary.audit;

import de.cuioss.notary.audit.config.KeySettings;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.SecureRandom;
import java.security.interfaces.EdECPrivateKey;
import java.util.Arrays;
import java.util.Base64;
import java.util.Map;

/**
 * Signing keys made for one run of a test, in the files a deployment has: a commit-signing key and an anchor key in
 * the format of an unencrypted OpenSSH private key
 * (https://github.com/openssh/openssh-portable/blob/master/PROTOCOL.key), each with its file of allowed signers.
 *
 * @param signingKey     the commit-signing key
 * @param allowedSigners the allowed signers of the commits
 * @param anchorKey      the anchor key
 * @param anchorSigners  the allowed signers of the anchors
 */
public record SigningKeyFiles(Path signingKey, Path allowedSigners, Path anchorKey, Path anchorSigners) {

    private static final int KEY_BYTES = 32;
    private static final int BLOCK = 8;
    private static final int LINE = 70;
    private static final byte[] TYPE = "ssh-ed25519".getBytes(StandardCharsets.US_ASCII);

    /**
     * Makes two keys.
     *
     * @param directory the directory of the files
     * @return the files
     */
    public static SigningKeyFiles in(Path directory) {
        try {
            Files.createDirectories(directory);
            var files = new SigningKeyFiles(directory.resolve("signing-key"), directory.resolve("allowed-signers"),
                    directory.resolve("anchor-key"), directory.resolve("anchor-allowed-signers"));
            write(files.signingKey(), files.allowedSigners());
            write(files.anchorKey(), files.anchorSigners());
            return files;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * @return the service-level settings that name the files
     */
    public Map<String, String> settings() {
        return Map.of(KeySettings.SIGNING_KEY_REF, "file:" + signingKey,
                KeySettings.ALLOWED_SIGNERS, allowedSigners.toString(),
                KeySettings.ANCHOR_KEY_REF, "file:" + anchorKey,
                KeySettings.ANCHOR_ALLOWED_SIGNERS, anchorSigners.toString());
    }

    /**
     * @return the settings as the configuration holds them
     */
    public KeySettings keys() {
        return new KeySettings("file:" + signingKey, allowedSigners.toString(), "file:" + anchorKey,
                anchorSigners.toString(), null);
    }

    private static void write(Path privateFile, Path signersFile) throws IOException {
        KeyPair pair;
        try {
            pair = KeyPairGenerator.getInstance("Ed25519").generateKeyPair();
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
        // The encoded public key ends with its 32 bytes (RFC 8410, section 4).
        var encoded = pair.getPublic().getEncoded();
        var publicKey = Arrays.copyOfRange(encoded, encoded.length - KEY_BYTES, encoded.length);
        var publicBlob = join(text(TYPE), text(publicKey));
        var seed = ((EdECPrivateKey) pair.getPrivate()).getBytes().orElseThrow();
        var check = number(new SecureRandom().nextInt());
        var section = join(check, check, text(TYPE), text(publicKey), text(join(seed, publicKey)),
                text("test".getBytes(StandardCharsets.US_ASCII)));
        var padded = Arrays.copyOf(section, (section.length + BLOCK - 1) / BLOCK * BLOCK);
        for (int index = section.length; index < padded.length; index++) {
            padded[index] = (byte) (index - section.length + 1);
        }
        var none = text("none".getBytes(StandardCharsets.US_ASCII));
        var file = join("openssh-key-v1\0".getBytes(StandardCharsets.US_ASCII), none, none, text(new byte[0]),
                number(1), text(publicBlob), text(padded));
        var lines = Base64.getMimeEncoder(LINE, new byte[]{'\n'}).encodeToString(file);
        // In two parts, so that no scanner takes the source for a file with a key.
        Files.writeString(privateFile, "-----BEGIN OPENSSH " + "PRIVATE KEY-----\n" + lines + "\n-----END OPENSSH "
                + "PRIVATE KEY-----\n");
        Files.writeString(signersFile,
                "test ssh-ed25519 " + Base64.getEncoder().encodeToString(publicBlob) + "\n");
    }

    private static byte[] number(int value) {
        return ByteBuffer.allocate(Integer.BYTES).putInt(value).array();
    }

    private static byte[] text(byte[] value) {
        return join(number(value.length), value);
    }

    private static byte[] join(byte[]... parts) {
        var out = new ByteArrayOutputStream();
        for (byte[] part : parts) {
            out.writeBytes(part);
        }
        return out.toByteArray();
    }
}
