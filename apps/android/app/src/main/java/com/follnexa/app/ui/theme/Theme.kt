package com.follnexa.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.material3.Typography
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.follnexa.app.ui.common.errorRes

/**
 * Follnexa brand palette — single source of truth. Every screen must read colours from
 * [MaterialTheme.colorScheme], never from literals.
 *
 * Contrast targets (WCAG AA):
 *   - Normal text ≥ 4.5:1 against its background.
 *   - Large text / UI components ≥ 3:1.
 *
 * Brand anchors:
 *   - Emerald #10B98A (light) / #34D399 (dark) — primary brand colour.
 *   - Teal — secondary, used for containers and accents.
 *   - Amber/Gold — tertiary, reserved for badges and containers; never for body text.
 *
 * `on*` roles are chosen explicitly so text/icon contrast never depends on Material
 * baseline defaults.
 */

/**
 * Light-scheme primary is emerald-700, not the brighter #10B98A used for the logo/mark.
 *
 * `primary` is not only a fill: Material3 also paints *content* with it — TextButton and
 * OutlinedButton labels, the focused TextField border/label, CircularProgressIndicator, and
 * every screen that writes `color = MaterialTheme.colorScheme.primary`. Measured ratios:
 *   #10B98A on #F8FAFC (background) = 2.41:1  -> fails AA 4.5:1 for normal text
 *   #10B98A on #FFFFFF (surface)    = 2.52:1  -> fails AA 4.5:1 for normal text
 *   #047857 on #F8FAFC              = 5.24:1  -> passes
 *   #047857 on #FFFFFF              = 5.48:1  -> passes
 * Because `onPrimary` must stay legible on that darker fill, the ink flips from near-black
 * to white (5.48:1). Darkening the one role fixes every consumer at once; the alternative
 * was overriding ~40 call sites across unrelated screens.
 */
private val BrandEmeraldLight = Color(0xFF047857)
private val BrandEmeraldDark = Color(0xFF34D399)
private val BrandTealLight = Color(0xFF0F766E)
private val BrandTealDark = Color(0xFF2DD4BF)
private val BrandGoldLight = Color(0xFFB45309)
private val BrandGoldDark = Color(0xFFFBBF24)

/** Ink for content on a brand fill (dark scheme). ≈7.9:1 on #34D399. */
private val BrandInkDark = Color(0xFF022C22)

/**
 * Border for unfocused OutlinedTextField / OutlinedButton / cards (WCAG 1.4.11 needs 3:1 for
 * UI component boundaries). The previous light value #E2E8F0 measured 1.23:1 on surface and
 * the dark value #334155 measured 1.72:1, so form outlines were effectively invisible.
 * #64748B measures 4.76:1 (light surface) / 3.75:1 (dark surface), so one value serves both.
 */
private val BrandOutline = Color(0xFF64748B)

/** Ink for content on a gold fill. */
private val GoldInkLight = Color(0xFF7C2D12)
private val GoldInkDark = Color(0xFF7C2D12)

private val LightColors = lightColorScheme(
    primary = BrandEmeraldLight,
    // White ink: 5.48:1 on #047857. Dark ink would be 3.2:1 and fail.
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = Color(0xFFECFDF5),
    onPrimaryContainer = Color(0xFF064E3B),
    secondary = BrandTealLight,
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = Color(0xFFCCFBF1),
    onSecondaryContainer = Color(0xFF115E59),
    tertiary = BrandGoldLight,
    onTertiary = Color(0xFFFFFFFF),
    tertiaryContainer = Color(0xFFFEF3C7),
    onTertiaryContainer = Color(0xFF7C2D12),
    background = Color(0xFFF8FAFC),
    onBackground = Color(0xFF0F172A),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF0F172A),
    surfaceVariant = Color(0xFFF1F5F9),
    onSurfaceVariant = Color(0xFF475569),
    inverseSurface = Color(0xFF0F172A),
    inverseOnSurface = Color(0xFFF8FAFC),
    inversePrimary = Color(0xFF34D399),
    error = Color(0xFFDC2626),
    onError = Color(0xFFFFFFFF),
    errorContainer = Color(0xFFFEE2E2),
    onErrorContainer = Color(0xFF991B1B),
    outline = BrandOutline,
)

private val DarkColors = darkColorScheme(
    primary = BrandEmeraldDark,
    onPrimary = BrandInkDark,
    primaryContainer = Color(0xFF064E3B),
    onPrimaryContainer = Color(0xFF34D399),
    secondary = BrandTealDark,
    onSecondary = Color(0xFF064E3B),
    secondaryContainer = Color(0xFF115E59),
    // #2DD4BF on #115E59 was 4.07:1 (selected FilterChip label failed AA). #5EEAD4 = 5.13:1.
    onSecondaryContainer = Color(0xFF5EEAD4),
    tertiary = BrandGoldDark,
    onTertiary = Color(0xFF7C2D12),
    tertiaryContainer = Color(0xFF451A03),
    onTertiaryContainer = Color(0xFFFBBF24),
    background = Color(0xFF0A0E15),
    onBackground = Color(0xFFF8FAFC),
    surface = Color(0xFF0F172A),
    onSurface = Color(0xFFF8FAFC),
    surfaceVariant = Color(0xFF1E293B),
    onSurfaceVariant = Color(0xFFCBD5E1),
    inverseSurface = Color(0xFFF8FAFC),
    inverseOnSurface = Color(0xFF0F172A),
    // Snackbar action label sits on inverseSurface (#F8FAFC): #10B98A was 2.41:1, #047857 is 5.24:1.
    inversePrimary = Color(0xFF047857),
    error = Color(0xFFF87171),
    onError = Color(0xFF450A0A),
    errorContainer = Color(0xFF7F1D1D),
    onErrorContainer = Color(0xFFFCA5A5),
    outline = BrandOutline,
)

private val FollnexaTypography = Typography(
    displayLarge = TextStyle(fontWeight = FontWeight.ExtraBold, fontSize = 34.sp),
    headlineMedium = TextStyle(fontWeight = FontWeight.ExtraBold, fontSize = 28.sp),
    titleLarge = TextStyle(fontWeight = FontWeight.Bold, fontSize = 22.sp),
    titleMedium = TextStyle(fontWeight = FontWeight.Bold, fontSize = 18.sp),
    bodyLarge = TextStyle(fontWeight = FontWeight.Normal, fontSize = 17.sp),
    bodyMedium = TextStyle(fontWeight = FontWeight.Normal, fontSize = 15.sp),
    labelLarge = TextStyle(fontWeight = FontWeight.Bold, fontSize = 15.sp),
    labelMedium = TextStyle(fontWeight = FontWeight.Normal, fontSize = 14.sp),
)

@Composable
fun FollnexaTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        typography = FollnexaTypography,
        content = content,
    )
}

/** Returns a localized string resource id for a server error code, delegating to the
 *  shared [errorRes] mapping so every screen uses identical wording. */
fun follnexaErrorRes(code: String?): Int = errorRes(code)
