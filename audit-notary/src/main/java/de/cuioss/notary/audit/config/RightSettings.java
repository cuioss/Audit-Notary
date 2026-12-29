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

import java.util.Collection;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/**
 * One entry of {@code audit-notary.yaml} → {@code rights}: what a group may do on a content element, on the
 * configuration area or on the organisation catalogs (AUN-AUTH-2, AUN-CONF-1). A repository grants no right.
 *
 * @param element the id of a content element, {@link PlacementMap#CONFIGURATION} or {@link PlacementMap#CATALOGS}
 * @param actions the actions
 */
public record RightSettings(String element, Set<Action> actions) {

    /**
     * Copies the actions.
     *
     * @param element the element
     * @param actions the actions
     */
    public RightSettings {
        actions = Set.copyOf(actions);
    }

    /**
     * Unites what the groups of a user are granted. Deny by default: a group without an entry grants nothing.
     *
     * @param rights the mapping group → rights
     * @param groups the user's groups
     * @return the actions per element, in the order of the elements' names; an element without a right is absent
     */
    public static Map<String, Set<Action>> granted(Map<String, List<RightSettings>> rights,
            Collection<String> groups) {
        var result = new TreeMap<String, Set<Action>>();
        for (String group : groups) {
            for (RightSettings right : rights.getOrDefault(group, List.of())) {
                if (!right.actions().isEmpty()) {
                    result.computeIfAbsent(right.element(), _ -> EnumSet.noneOf(Action.class))
                            .addAll(right.actions());
                }
            }
        }
        return result;
    }
}
