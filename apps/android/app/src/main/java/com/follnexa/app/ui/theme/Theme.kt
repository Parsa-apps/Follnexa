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

private val BrandEmeraldLight = Color(0xFF10B98A)
private val BrandEmeraldDark = Color(0xFF34D399)
private val BrandTealLight = Color(0xFF0F766E)
private val BrandTealDark = Color(0xFF2DD4BF)
private val BrandGoldLight = Color(0xFFB45309)
private val BrandGoldDark = Color(0xFFFBBF24)

/** Ink for content on a brand fill (light scheme). ≈7.3:1 on emerald, ≈9:1 on teal. */
private val BrandInkLight = Color(0xFF04231A)
/** Ink for content on a brand fill (dark scheme). */
private val BrandInkDark = Color(0xFF022C22)

/** Ink for content on a gold fill. */
private val GoldInkLight = Color(0xFF7C2D12)
private val GoldInkDark = Color(0xFF7C2D12)

private val LightColors = lightColorScheme(
    primary = BrandEmeraldLight,
    onPrimary = BrandInkLight,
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
    outline = Color(0xFFE2E8F0),
)

private val DarkColors = darkColorScheme(
    primary = BrandEmeraldDark,
    onPrimary = BrandInkDark,
    primaryContainer = Color(0xFF064E3B),
    onPrimaryContainer = Color(0xFF34D399),
    secondary = BrandTealDark,
    onSecondary = Color(0xFF064E3B),
    secondaryContainer = Color(0xFF115E59),
    onSecondaryContainer = Color(0xFF2DD4BF),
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
    inversePrimary = Color(0xFF10B98A),
    error = Color(0xFFF87171),
    onError = Color(0xFF450A0A),
    errorContainer = Color(0xFF7F1D1D),
    onErrorContainer = Color(0xFFFCA5A5),
    outline = Color(0xFF334155),
)

private val FollnexaTypography = Typography(
    displayLarge = TextStyle(fontWeight = FontWeight.ExtraBold, fontSize = 34.sp),
    headlineMedium = TextStyle(fontWeight = FontWeight.ExtraBold, fontSize = 28.sp),
    titleLarge = TextStyle(fontWeight = FontWeight.Bold, fontSize = 22.sp),
    titleMedium = TextStyle(fontWeight = FontWeight.Bold, fontSize = 18.sp),
    bodyLarge = TextStyle(fontWeight = FontWeight.Regular, fontSize = 17.sp),
    bodyMedium = TextStyle(fontWeight = FontWeight.Regular, fontSize = 15.sp),
    labelLarge = TextStyle(fontWeight = FontWeight.Bold, fontSize = 15.sp),
    labelMedium = TextStyle(fontWeight = FontWeight.Regular, fontSize = 14.sp),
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
