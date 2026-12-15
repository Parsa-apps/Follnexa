package com.follnexa.app.ui

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import org.junit.Rule
import org.junit.Test

/**
 * UI tests for `LoginScreen`.
 *
 * NOTE: These tests verify layout/structure only until an injectable `AppViewModel` seam
 * is added to `AppContainer` (see parsa-qa report). Robolectric + Android emulator required
 * to execute; mark UNVERIFIED until CI runs.
 */
class LoginScreenTest {
    @get:Rule
    val composeTestRule = createAndroidComposeRule<LoginTestActivity>()

    @Test
    fun rendersEmailField() {
        composeTestRule.onNodeWithText("Email").assertExists()
    }

    @Test
    fun rendersPasswordField() {
        composeTestRule.onNodeWithText("Password").assertExists()
    }

    @Test
    fun rendersSignInButton() {
        composeTestRule.onNodeWithText("Sign in").assertExists()
    }

    @Test
    fun rendersRegisterLink() {
        composeTestRule.onNodeWithText("Create an account").assertExists()
    }

    @Test
    fun rendersWelcomeHeading() {
        composeTestRule.onNodeWithText("Welcome back").assertExists()
    }
}
