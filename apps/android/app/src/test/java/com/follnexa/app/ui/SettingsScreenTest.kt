package com.follnexa.app.ui

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import org.junit.Rule
import org.junit.Test

/**
 * UI tests for `SettingsScreen`.
 *
 * Covers: profile edit (Name/Bio/City), Save profile, language/theme chips, Logout.
 *
 * NOTE: Requires injectable `AppViewModel` seam for `AppContainer`; Robolectric + Android
 * emulator required to execute; mark UNVERIFIED until CI runs.
 */
class SettingsScreenTest {
    @get:Rule
    val composeTestRule = createAndroidComposeRule<LoginTestActivity>()

    @Test
    fun rendersNameField() {
        composeTestRule.onNodeWithText("Name").assertExists()
    }

    @Test
    fun rendersBioField() {
        composeTestRule.onNodeWithText("Bio").assertExists()
    }

    @Test
    fun rendersCityField() {
        composeTestRule.onNodeWithText("City").assertExists()
    }

    @Test
    fun rendersSaveProfileButton() {
        composeTestRule.onNodeWithText("Save profile").assertExists()
    }

    @Test
    fun rendersLanguageChips() {
        composeTestRule.onNodeWithText("English").assertExists()
        composeTestRule.onNodeWithText("فارسی").assertExists()
    }

    @Test
    fun rendersThemeChips() {
        composeTestRule.onNodeWithText("System").assertExists()
        composeTestRule.onNodeWithText("Light").assertExists()
        composeTestRule.onNodeWithText("Dark").assertExists()
    }

    @Test
    fun rendersLogoutButton() {
        composeTestRule.onNodeWithText("Logout").assertExists()
    }
}
