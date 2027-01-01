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

import java.time.DateTimeException;
import java.time.Duration;
import java.time.LocalDate;
import java.time.Period;

/**
 * Reads and checks {@code save}, {@code drafts}, {@code anchor} and {@code directory} of {@code audit-notary.yaml}
 * (AUN-CONF-1). A value that cannot be used is a violation, and its default takes its place; an
 * anchor provider that cannot be used counts as none, so that no key is asked for it.
 *
 * @param root the mapping of the file
 */
record StoreReader(YamlNode root) {

    /** The bound of the schema (doc/specification/rest-api.adoc, the configuration). */
    private static final int MOST_ATTEMPTS = 20;
    private static final int MOST_YEARS = 100;
    private static final String PROVIDER = "provider";
    private static final StoreSettings DEFAULTS = StoreSettings.DEFAULTS;

    StoreSettings read() {
        var anchor = section(root, "anchor");
        var directory = section(root, "directory");
        personsProvider(section(directory, "persons").child(PROVIDER));
        return new StoreSettings(maxAttempts(section(root, "save").child("max-attempts")),
                period(section(root, "drafts").child("expiry"), DEFAULTS.draftExpiry()),
                anchoring(anchor.child(PROVIDER)),
                PolicyReader.duration(anchor.child("checkpoint-interval"), DEFAULTS.checkpointInterval()),
                period(directory.child("confirmation-interval"), DEFAULTS.confirmationInterval()));
    }

    private static YamlNode section(YamlNode parent, String key) {
        return PolicyReader.optionalMapping(parent.child(key));
    }

    private static int maxAttempts(YamlNode node) {
        if (!node.isPresent()) {
            return DEFAULTS.maxAttempts();
        }
        if (!(node.value() instanceof Number number) || number.doubleValue() != number.longValue()) {
            node.report(ViolationCode.TYPE, "must be a whole number");
            return DEFAULTS.maxAttempts();
        }
        var attempts = number.longValue();
        if (attempts < 1) {
            node.report(ViolationCode.MINIMUM, "must be at least 1");
            return DEFAULTS.maxAttempts();
        }
        if (attempts > MOST_ATTEMPTS) {
            node.report(ViolationCode.MAXIMUM, "must be at most " + MOST_ATTEMPTS);
            return DEFAULTS.maxAttempts();
        }
        return (int) attempts;
    }

    private static StoreSettings.Anchoring anchoring(YamlNode node) {
        if (!node.isPresent()) {
            return DEFAULTS.anchoring();
        }
        return switch (node.optionalText().orElse("")) {
            case "signed" -> StoreSettings.Anchoring.SIGNED;
            case "none" -> StoreSettings.Anchoring.NONE;
            case "rfc3161" -> {
                node.report(ViolationCode.ENUM,
                        "rfc3161 is not supported yet (the timestamp client is not built); use signed or none");
                yield StoreSettings.Anchoring.NONE;
            }
            // The text reader has reported a value that is no text.
            case "" -> StoreSettings.Anchoring.NONE;
            default -> {
                node.report(ViolationCode.ENUM, "must be signed or none");
                yield StoreSettings.Anchoring.NONE;
            }
        };
    }

    private static void personsProvider(YamlNode node) {
        node.optionalText().filter(provider -> !"git".equals(provider))
                .ifPresent(_ -> node.report(ViolationCode.ENUM, "must be git"));
    }

    private static Period period(YamlNode node, Period fallback) {
        var text = node.optionalText();
        if (text.isEmpty()) {
            return fallback;
        }
        try {
            var period = Period.parse(text.get());
            if (!period.isZero() && !period.isNegative() && isWithinBound(period)) {
                return period;
            }
            node.report(ViolationCode.PERIOD, "must be a positive ISO 8601 period of at most " + MOST_YEARS + " years");
        } catch (DateTimeException _) {
            node.report(ViolationCode.PERIOD, "must be an ISO 8601 period such as P30D");
        }
        return fallback;
    }

    private static boolean isWithinBound(Period period) {
        try {
            return !LocalDate.EPOCH.plus(period).isAfter(LocalDate.EPOCH.plusYears(MOST_YEARS));
        } catch (DateTimeException | ArithmeticException _) {
            return false;
        }
    }

    /** Whether a duration is one the Git library takes: at most 100 years of 365.25 days. */
    static boolean isWithinBound(Duration duration) {
        return duration.compareTo(Duration.ofDays(MOST_YEARS * 36_525L / 100)) <= 0;
    }
}
