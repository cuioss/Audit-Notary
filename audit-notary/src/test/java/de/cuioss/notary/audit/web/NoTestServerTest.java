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

import io.quarkus.test.junit.QuarkusTest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

@QuarkusTest
@DisplayName("The application holds nothing of the test server (AUN-TEST-1)")
class NoTestServerTest {

    @ParameterizedTest
    @ValueSource(strings = {"de.cuioss.notary.audit.testserver.TestServerRoutes",
            "de.cuioss.notary.audit.testserver.Answers", "de.cuioss.notary.audit.mock.runtime.MockEngine"})
    @DisplayName("no class of the test server or of the mock is on the class path of the application")
    void classPath(String name) {
        assertThrows(ClassNotFoundException.class, () -> Class.forName(name));
    }

    @Test
    @DisplayName("the application answers the control routes 404")
    void controlRoutes() {
        given().post("/mock/reset").then().statusCode(404);
        given().post("/mock/scenario").then().statusCode(404);
        given().post("/mock/sessions/clear").then().statusCode(404);
        given().delete("/mock/acts").then().statusCode(404);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/mock/state", "/mock/scenarios", "/mock/acts"})
    @DisplayName("a GET for a control route gets the page of the web app, as every address it does not serve")
    void controlRouteRead(String path) {
        var answer = given().get(path).then().statusCode(200).contentType("text/html").extract().asString();

        assertEquals(given().get("/no-such-page").asString(), answer);
    }
}
