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
package de.cuioss.notary.audit.security;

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
 * Derives the rights of a user from the identity-provider groups through {@code audit-notary.yaml} → {@code rights}
 * (AUN-AUTH-2), per content element, for the configuration area and for the catalogs; a repository grants no right.
 * Deny by default: a group without mapping grants nothing, and nothing else grants a right.
 */
@ApplicationScoped
public class RightsMapper {

    private final Map<String, List<RightSettings>> rights;

    /**
     * @param configuration the configuration
     */
    @Inject
    public RightsMapper(AuditNotaryConfiguration configuration) {
        this(configuration.rights());
    }

    /**
     * @param rights the mapping group → rights
     */
    RightsMapper(Map<String, List<RightSettings>> rights) {
        this.rights = Map.copyOf(rights);
    }

    /**
     * @param groups the user's groups
     * @return the actions per element (the id of a content element, {@code configuration} or {@code catalogs}), in
     *         the order of the elements' names; an element without a right is absent
     */
    public Map<String, Set<Action>> rightsOf(Collection<String> groups) {
        return RightSettings.granted(rights, groups);
    }

    /**
     * @param groups  the user's groups
     * @param element the id of a content element, {@code configuration} or {@code catalogs}
     * @param action  the action
     * @return whether one of the groups maps the action on the element; whether a user may read an element is asked
     *         of {@code service.ContentAccess}, the one place every reading path asks
     */
    public boolean permits(Collection<String> groups, String element, Action action) {
        return rightsOf(groups).getOrDefault(element, Set.of()).contains(action);
    }
}
