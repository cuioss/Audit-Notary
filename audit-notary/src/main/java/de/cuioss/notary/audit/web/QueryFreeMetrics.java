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
package de.cuioss.notary.audit.web;

import io.micrometer.core.instrument.Meter;
import io.micrometer.core.instrument.Tag;
import io.micrometer.core.instrument.config.MeterFilter;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.ArrayList;

/**
 * Keeps the query string of a request out of the metrics (AUN-DP-5): the tag {@code uri} of every meter ends before the
 * first {@code ?}.
 * <p>
 * Without it a request that matched no path template is counted under its address with the query, read in Quarkus 4.0.2.1:
 * {@code HttpRequestMetric} starts with the URI of the request, {@code applyTemplateMatching} returns it when there is no
 * template, and {@code HttpCommonTags.uri} takes it as the tag for a status below 300, for one from 400 except 404, and
 * for a request the client reset. Quarkus applies every {@code MeterFilter} bean to its registries
 * (https://quarkus.io/guides/telemetry-micrometer#meter-filter).
 */
@ApplicationScoped
public class QueryFreeMetrics implements MeterFilter {

    private static final String URI = "uri";
    /** The value Quarkus gives the address {@code /} ({@code HttpCommonTags.URI_ROOT}). */
    private static final String ROOT = "root";

    @Override
    public Meter.Id map(Meter.Id id) {
        var uri = id.getTag(URI);
        if (uri == null || uri.indexOf('?') < 0) {
            return id;
        }
        var tags = new ArrayList<>(id.getTags());
        tags.replaceAll(tag -> URI.equals(tag.getKey()) ? Tag.of(URI, path(uri)) : tag);
        return id.replaceTags(tags);
    }

    private static String path(String uri) {
        var end = uri.indexOf('?');
        // Quarkus drops slashes at the end of an address, which it cannot see in front of a query.
        while (end > 0 && uri.charAt(end - 1) == '/') {
            end--;
        }
        return end == 0 ? ROOT : uri.substring(0, end);
    }
}
