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
package de.cuioss.notary.audit.config;

/**
 * The codes of a violation, as the register lists them ({@code doc/specification/rest-api.adoc}, The Codes of a
 * Violation). A violation of severity {@link Severity#ERROR} refuses the configuration, one of severity
 * {@link Severity#WARNING} refuses nothing.
 */
public enum ViolationCode {

    /** A required key is missing. */
    REQUIRED,
    /** A value of another type than the key takes. */
    TYPE,
    /** A value outside the closed set of the key. */
    ENUM,
    /** A text that does not have the form of the key. */
    PATTERN,
    /** A number below the least one the key takes. */
    MINIMUM,
    /** A number above the greatest one the key takes. */
    MAXIMUM,
    /** A list with fewer entries than the key takes. */
    MIN_ITEMS,
    /** A key the file does not know. */
    UNKNOWN_PROPERTY,
    /** A file that is no valid YAML or, for a SAMM model file, no valid JSON. */
    SYNTAX,
    /** A file that is needed and missing or cannot be read. */
    FILE_NOT_FOUND,
    /** A placeholder that has no value, or one in a file that takes none. */
    PLACEHOLDER,
    /** A period or duration that cannot be used. */
    PERIOD,
    /** Two repositories with one alias. */
    DUPLICATE_ALIAS,
    /** An alias that is no name for a repository. */
    RESERVED_ALIAS,
    /** Two repositories with one remote. */
    DUPLICATE_REMOTE,
    /** A remote of another origin than the first one. */
    REMOTE_ORIGIN,
    /** A reference to something the configuration does not hold. */
    REFERENCE_NOT_FOUND,
    /** An idle timeout longer than the lifetime of the session. */
    SESSION_LIFETIME,
    /** An id that is no content element. */
    UNKNOWN_CATEGORY,
    /** A content element listed twice in {@code categories}. */
    DUPLICATE_CATEGORY,
    /** A content element without an entry in {@code categories}. */
    CATEGORY_MISSING,
    /** A document type the document category does not have. */
    UNKNOWN_KIND,
    /** A module file of a module the release does not know. */
    UNKNOWN_MODULE,
    /** An id in a file that differs from the name of the file or its directory. */
    ID_MISMATCH,
    /** The id of a document category or of a document type is none a link can name. */
    ID_PATTERN,
    /**
     * The id of a document category is reserved, or is a key of {@code placement} that places something else; or a
     * rail group has the id of the group of the fixed lenses.
     */
    RESERVED_ID,
    /** A module part its module does not declare. */
    UNKNOWN_PART,
    /** A module part its module declares and the file does not list. */
    PART_MISSING,
    /** A module part that is off while another part relies on it. */
    PART_REQUIRED,
    /** An entry the release offers and the file does not list. */
    ENTRY_MISSING,
    /** An entry listed twice. */
    DUPLICATE_ENTRY,
    /** Two rail groups with one id. */
    DUPLICATE_GROUP,
    /** Two entries of {@code placement} in one repository whose paths are equal or one inside the other. */
    PATH_OVERLAP,
    /** A further entry or a day on an entry of {@code placement} that does not roll over. */
    NO_ROLLOVER,
    /** Entries of one element in {@code placement} whose days do not follow each other from an entry without one. */
    ROLLOVER_DAY,
    /** An official original of a SAMM model version that differs from the one the release ships. */
    MODEL_ORIGINAL_CHANGED,
    /** A translation of a SAMM model version that breaks the structural rule. */
    MODEL_STRUCTURE,
    /** The files of a SAMM model version whose original the release does not ship, so that nothing compares them. */
    MODEL_NOT_SHIPPED(Severity.WARNING),
    /** An icon name outside the closed icon set. */
    ICON_UNKNOWN(Severity.WARNING),
    /** A business function whose security practices are all switched off. */
    FUNCTION_EMPTY(Severity.WARNING);

    /** What a violation does to the configuration. */
    public enum Severity {
        /** Refuses the configuration. */
        ERROR,
        /** Is reported and refuses nothing. */
        WARNING
    }

    private final Severity severity;

    ViolationCode() {
        this(Severity.ERROR);
    }

    ViolationCode(Severity severity) {
        this.severity = severity;
    }

    /**
     * @return the severity of every violation with this code
     */
    public Severity severity() {
        return severity;
    }
}
