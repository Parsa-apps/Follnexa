package com.follnexa.app.ui.theme

import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import kotlin.math.pow

/**
 * Guards the accessibility contract of the Follnexa palette.
 *
 * The hex values below mirror `Theme.kt` and the two `themes.xml` files. They are duplicated
 * on purpose: this test must run on a plain JVM (no Robolectric, no device), and it has to
 * fail when somebody "refreshes" a brand colour without re-measuring contrast.
 *
 * Thresholds follow WCAG 2.1:
 *   1.4.3 Contrast (Minimum)      -> 4.5:1 for normal text.
 *   1.4.11 Non-text Contrast      -> 3:1 for UI component boundaries and meaningful graphics.
 *
 * Run with `./gradlew :app:testDebugUnitTest --tests '*ColorContrastTest'` in GitHub Actions.
 */
class ColorContrastTest {

    // ---- Light scheme -------------------------------------------------------------------
    private val lightPrimary = "#047857"
    private val lightOnPrimary = "#FFFFFF"
    private val lightBackground = "#F8FAFC"
    private val lightSurface = "#FFFFFF"
    private val lightOnSurface = "#0F172A"
    private val lightOnSurfaceVariant = "#475569"
    private val lightError = "#DC2626"
    private val lightOnError = "#FFFFFF"
    private val lightOutline = "#64748B"
    private val lightSecondaryContainer = "#CCFBF1"
    private val lightOnSecondaryContainer = "#115E59"
    private val lightPrimaryContainer = "#ECFDF5"
    private val lightOnPrimaryContainer = "#064E3B"

    // ---- Dark scheme --------------------------------------------------------------------
    private val darkPrimary = "#34D399"
    private val darkOnPrimary = "#022C22"
    private val darkBackground = "#0A0E15"
    private val darkSurface = "#0F172A"
    private val darkOnSurface = "#F8FAFC"
    private val darkOnSurfaceVariant = "#CBD5E1"
    private val darkError = "#F87171"
    private val darkOnError = "#450A0A"
    private val darkOutline = "#64748B"
    private val darkSecondaryContainer = "#115E59"
    private val darkOnSecondaryContainer = "#5EEAD4"
    private val darkPrimaryContainer = "#064E3B"
    private val darkOnPrimaryContainer = "#34D399"
    private val darkInverseSurface = "#F8FAFC"
    private val darkInversePrimary = "#047857"

    // ---- Splash / brand mark ------------------------------------------------------------
    private val splashBackgroundLight = "#F1F5F9"
    private val splashBackgroundDark = "#070B12"
    private val markStrokePrimary = "#047857"
    private val markStrokeSecondary = "#0D9488"
    private val markStrokeAccent = "#B45309"

    @Test
    fun `light scheme text roles meet AA`() {
        assertContrast(lightOnSurface, lightSurface, 4.5, "onSurface / surface")
        assertContrast(lightOnSurfaceVariant, lightSurface, 4.5, "onSurfaceVariant / surface")
        assertContrast(lightOnSurfaceVariant, lightBackground, 4.5, "onSurfaceVariant / background")
        assertContrast(lightPrimary, lightBackground, 4.5, "primary as text / background")
        assertContrast(lightPrimary, lightSurface, 4.5, "primary as text / surface")
        assertContrast(lightOnPrimary, lightPrimary, 4.5, "onPrimary / primary (button label)")
        assertContrast(lightOnPrimaryContainer, lightPrimaryContainer, 4.5, "onPrimaryContainer / primaryContainer")
        assertContrast(lightOnSecondaryContainer, lightSecondaryContainer, 4.5, "onSecondaryContainer / secondaryContainer (chip)")
        assertContrast(lightError, lightBackground, 4.5, "error as text / background")
        assertContrast(lightOnError, lightError, 4.5, "onError / error (badge label)")
    }

    @Test
    fun `dark scheme text roles meet AA`() {
        assertContrast(darkOnSurface, darkSurface, 4.5, "onSurface / surface")
        assertContrast(darkOnSurfaceVariant, darkSurface, 4.5, "onSurfaceVariant / surface")
        assertContrast(darkPrimary, darkSurface, 4.5, "primary as text / surface")
        assertContrast(darkPrimary, darkBackground, 4.5, "primary as text / background")
        assertContrast(darkOnPrimary, darkPrimary, 4.5, "onPrimary / primary (button label)")
        assertContrast(darkOnPrimaryContainer, darkPrimaryContainer, 4.5, "onPrimaryContainer / primaryContainer")
        assertContrast(darkOnSecondaryContainer, darkSecondaryContainer, 4.5, "onSecondaryContainer / secondaryContainer (chip)")
        assertContrast(darkError, darkBackground, 4.5, "error as text / background")
        assertContrast(darkOnError, darkError, 4.5, "onError / error (badge label)")
        assertContrast(darkInversePrimary, darkInverseSurface, 4.5, "inversePrimary / inverseSurface (snackbar action)")
    }

    @Test
    fun `form outlines meet non-text contrast in both schemes`() {
        assertContrast(lightOutline, lightSurface, 3.0, "light outline / surface")
        assertContrast(lightOutline, lightBackground, 3.0, "light outline / background")
        assertContrast(darkOutline, darkSurface, 3.0, "dark outline / surface")
        assertContrast(darkOutline, darkBackground, 3.0, "dark outline / background")
    }

    @Test
    fun `system bar icons stay visible on every window background`() {
        // Light theme -> dark icons over #F8FAFC / #F1F5F9. Dark theme -> light icons.
        assertContrast("#0F172A", lightBackground, 3.0, "light status-bar icons / app background")
        assertContrast("#0F172A", splashBackgroundLight, 3.0, "light status-bar icons / splash background")
        assertContrast("#FFFFFF", darkBackground, 3.0, "dark status-bar icons / app background")
        assertContrast("#FFFFFF", splashBackgroundDark, 3.0, "dark status-bar icons / splash background")
    }

    @Test
    fun `brand mark stays visible on both splash backgrounds`() {
        for (stroke in listOf(markStrokePrimary, markStrokeSecondary, markStrokeAccent)) {
            assertContrast(stroke, splashBackgroundLight, 3.0, "mark $stroke / light splash")
            assertContrast(stroke, splashBackgroundDark, 3.0, "mark $stroke / dark splash")
        }
    }

    @Test
    fun `theme xml declares theme-following system bar icon contrast`() {
        val valuesDir = File("src/main/res/values")
        val nightDir = File("src/main/res/values-night")
        val light = File(valuesDir, "themes.xml")
        val dark = File(nightDir, "themes.xml")

        // Skipped (not failed) if the test working directory is not the :app module.
        assumeTrue("themes.xml not reachable from ${File(".").absolutePath}", light.isFile)
        assumeTrue("values-night/themes.xml is missing", dark.isFile)

        val lightXml = light.readText()
        val darkXml = dark.readText()

        assertTrue("light windowLightStatusBar must be true", lightXml.contains("""android:windowLightStatusBar">true<"""))
        assertTrue("light windowLightNavigationBar must be true", lightXml.contains("""android:windowLightNavigationBar">true<"""))
        assertTrue("dark windowLightStatusBar must be false", darkXml.contains("""android:windowLightStatusBar">false<"""))
        assertTrue("dark windowLightNavigationBar must be false", darkXml.contains("""android:windowLightNavigationBar">false<"""))
        assertTrue("light theme must use a light parent", lightXml.contains("Theme.Material.Light.NoActionBar"))
        assertTrue("dark theme must use a dark parent", darkXml.contains("""parent="@android:style/Theme.Material.NoActionBar""""))
        // Both variants must style the splash theme, otherwise the launch frame is unstyled.
        assertTrue("light splash theme missing", lightXml.contains("Theme.Follnexa.Splash"))
        assertTrue("dark splash theme missing", darkXml.contains("Theme.Follnexa.Splash"))
    }

    // ---- WCAG 2.1 relative luminance / contrast ratio ------------------------------------

    private fun assertContrast(foreground: String, background: String, min: Double, label: String) {
        val ratio = contrastRatio(foreground, background)
        assertTrue(
            "$label: $foreground on $background = %.2f:1, needs %.1f:1".format(ratio, min),
            ratio >= min,
        )
    }

    private fun contrastRatio(a: String, b: String): Double {
        val la = relativeLuminance(a)
        val lb = relativeLuminance(b)
        val lighter = maxOf(la, lb)
        val darker = minOf(la, lb)
        return (lighter + 0.05) / (darker + 0.05)
    }

    private fun relativeLuminance(hex: String): Double {
        val clean = hex.removePrefix("#")
        require(clean.length == 6) { "expected #RRGGBB, got $hex" }
        val r = clean.substring(0, 2).toInt(16) / 255.0
        val g = clean.substring(2, 4).toInt(16) / 255.0
        val b = clean.substring(4, 6).toInt(16) / 255.0
        return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
    }

    private fun channel(value: Double): Double =
        if (value <= 0.04045) value / 12.92 else ((value + 0.055) / 1.055).pow(2.4)
}
