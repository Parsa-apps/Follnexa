package com.follnexa.app.ui

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import org.junit.Rule
import org.junit.Test

/**
 * UI tests for `ProfileScreen`.
 *
 * Covers: profile display (name/email/role/points/referral), language/theme chips,
 * Refresh session, Sign out, and workspace navigation buttons.
 *
 * NOTE: Requires injectable `AppViewModel` seam for `AppContainer`; Robolectric + Android
 * emulator required to execute; mark UNVERIFIED until CI runs.
 */
class ProfileScreenTest {
    @get:Rule
    val composeTestRule = createAndroidComposeRule<LoginTestActivity>()

    @Test
    fun rendersProfileHeading() {
        composeTestRule.onNodeWithText("Profile & Settings").assertExists()
    }

    @Test
    fun rendersRoleField() {
        composeTestRule.onNodeWithText("Role:").assertExists()
    }

    @Test
    fun rendersPointsField() {
        composeTestRule.onNodeWithText("Points:").assertExists()
    }

    @Test
    fun rendersLanguageChips() {
        composeTestRule.onNodeWithText("فارسی").assertExists()
        composeTestRule.onNodeWithText("English").assertExists()
    }

    @Test
    fun rendersThemeChips() {
        composeTestRule.onNodeWithText("System").assertExists()
        composeTestRule.onNodeWithText("Light").assertExists()
        composeTestRule.onNodeWithText("Dark").assertExists()
    }

    @Test
    fun rendersRefreshSessionButton() {
        composeTestRule.onNodeWithText("Refresh session").assertExists()
    }

    @Test
    fun rendersSignOutButton() {
        composeTestRule.onNodeWithText("Sign out").assertExists()
    }

    @Test
    fun rendersWorkspaceButtons() {
        composeTestRule.onNodeWithText("Points & ledger").assertExists()
        composeTestRule.onNodeWithText("Referrals").assertExists()
        composeTestRule.onNodeWithText("Content Studio").assertExists()
        composeTestRule.onNodeWithText("Creators").assertExists()
        composeTestRule.onNodeWithText("Settings").assertExists()
    }
}
