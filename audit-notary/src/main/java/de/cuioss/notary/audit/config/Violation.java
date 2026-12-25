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
 * One violation of the configuration: where, which code and which rule (AUN-CONF-1).
 *
 * @param file    the path of the file in the configuration directory, e.g. {@code modules/samm.yaml}
 * @param pointer the JSON Pointer into the file (RFC 6901); empty for the file as a whole
 * @param code    the code of the register
 * @param rule    what is wrong, without the value (a value may be a secret's reference or a URL with user information)
 */
public record Violation(String file, String pointer, ViolationCode code, String rule) {

    /**
     * @return the place as the log names it: the file, and the pointer after a {@code #} when there is one
     */
    public String place() {
        return pointer.isEmpty() ? file : file + "#" + pointer;
    }

    /**
     * @return whether the violation refuses nothing
     */
    public boolean isWarning() {
        return code.severity() == ViolationCode.Severity.WARNING;
    }
}
