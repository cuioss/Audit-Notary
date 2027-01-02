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

import de.cuioss.notary.audit.config.KeySettings;
import de.cuioss.notary.audit.config.ServiceLevel;
import de.cuioss.notary.audit.config.Violation;
import de.cuioss.notary.audit.config.ViolationCode;
import org.eclipse.jgit.transport.CredentialItem;
import org.eclipse.jgit.transport.CredentialsProvider;
import org.eclipse.jgit.transport.URIish;
import org.eclipse.jgit.transport.UsernamePasswordCredentialsProvider;
import org.jspecify.annotations.Nullable;

import java.io.IOException;
import java.nio.charset.CharacterCodingException;
import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;

/**
 * The one Git credential of the technical user, sent with every fetch and push to a remote that asks for one
 * (doc/specification/authentication.adoc, AUN-AUTH-5). It is the one class of the application that names JGit, because
 * the technical user of the {@code git-store} library takes this type.
 * <p>
 * The file of the credential holds one line, {@code <user name>:<token>}. It is read at the start. No text of this
 * class holds the user name, the token or the path of the file.
 */
final class GitCredential extends CredentialsProvider {

    /** No credential, for remotes that ask for none: one that asks refuses the fetch and the push. */
    static final GitCredential NONE = new GitCredential(null);

    private static final String UNREADABLE = "names a file that cannot be read";
    private static final String MALFORMED = "names a file that does not hold one line <user name>:<token>";

    private final @Nullable CredentialsProvider account;

    private GitCredential(@Nullable CredentialsProvider account) {
        this.account = account;
    }

    /**
     * Reads the credential a setting names.
     *
     * @param reference the validated reference {@code file:<path>}; {@code null} when no remote needs a credential
     * @return the credential, or what is wrong with the file
     */
    static Reading read(@Nullable String reference) {
        if (reference == null) {
            return new Reading(NONE, null);
        }
        String content;
        try {
            content = Files.readString(Path.of(KeySettings.path(reference)));
        } catch (CharacterCodingException _) {
            return refused(ViolationCode.PATTERN, MALFORMED);
        } catch (IOException | InvalidPathException _) {
            // Not handed on: the message of either holds the path.
            return refused(ViolationCode.FILE_NOT_FOUND, UNREADABLE);
        }
        var line = withoutLineEnd(content);
        // A user name holds no colon (RFC 7617, section 2), so the first one ends it.
        var colon = line.indexOf(':');
        if (colon < 0 || line.codePoints().anyMatch(GitCredential::isInvisible)) {
            return refused(ViolationCode.PATTERN, MALFORMED);
        }
        var user = line.substring(0, colon);
        var token = line.substring(colon + 1);
        if (isPaddedOrEmpty(user) || isPaddedOrEmpty(token)) {
            return refused(ViolationCode.PATTERN, MALFORMED);
        }
        return new Reading(new GitCredential(new UsernamePasswordCredentialsProvider(user, token)), null);
    }

    private static String withoutLineEnd(String content) {
        if (content.endsWith("\r\n")) {
            return content.substring(0, content.length() - 2);
        }
        return content.endsWith("\n") ? content.substring(0, content.length() - 1) : content;
    }

    /** A control or a format character, such as the byte order mark an editor writes in front of the text. */
    private static boolean isInvisible(int character) {
        return Character.isISOControl(character) || Character.getType(character) == Character.FORMAT;
    }

    private static boolean isPaddedOrEmpty(String part) {
        return part.isEmpty() || !part.equals(part.strip());
    }

    private static Reading refused(ViolationCode code, String rule) {
        return new Reading(null, ServiceLevel.violation(KeySettings.GIT_CREDENTIAL_REF, code, rule));
    }

    @Override
    public boolean isInteractive() {
        return false;
    }

    @Override
    public boolean supports(CredentialItem... items) {
        return account != null && account.supports(items);
    }

    @Override
    public boolean get(URIish uri, CredentialItem... items) {
        return account != null && account.get(uri, items);
    }

    /**
     * @return the name of the class, never a part of the credential
     */
    @Override
    public String toString() {
        return "GitCredential";
    }

    /**
     * What reading the file answers: the credential or the violation, never both.
     *
     * @param credential the credential; {@code null} when the file cannot be used
     * @param violation  what is wrong with the file, without its content and its path; {@code null} for a credential
     */
    record Reading(@Nullable GitCredential credential, @Nullable Violation violation) {
    }
}
