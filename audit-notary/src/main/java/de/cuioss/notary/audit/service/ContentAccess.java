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

import de.cuioss.notary.audit.config.Action;
import de.cuioss.notary.audit.config.AuditNotaryConfiguration;
import de.cuioss.notary.audit.config.RightSettings;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Says whether a user may read a content element, the configuration area or the organisation catalogs (AUN-AUTH-2).
 * Every path that returns documents or their traces asks here, and by the element, never by the repository: several
 * elements share one repository, so the right on one of them says nothing about the others
 * (doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc, Rights per Content Element).
 */
@ApplicationScoped
public class ContentAccess {

    private final Map<String, List<RightSettings>> rights;

    /**
     * @param configuration the configuration
     */
    @Inject
    public ContentAccess(AuditNotaryConfiguration configuration) {
        this(configuration.rights());
    }

    /**
     * @param rights the mapping group → rights
     */
    ContentAccess(Map<String, List<RightSettings>> rights) {
        this.rights = Map.copyOf(rights);
    }

    /**
     * @param groups  the user's groups
     * @param element the id of a content element, {@code configuration} or {@code catalogs}
     * @return whether one of the groups is granted {@code read} on the element; {@code false} for every element no
     *         entry of {@code rights} names for one of the groups, whichever repository holds it
     */
    public boolean mayRead(Collection<String> groups, String element) {
        return RightSettings.granted(rights, groups).getOrDefault(element, Set.of()).contains(Action.READ);
    }
}
