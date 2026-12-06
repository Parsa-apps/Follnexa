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
import com.follnexa.app.R

private val BrandEmerald = Color(0xFF10B98A)
private val BrandTeal = Color(0xFF33D6A4)
private val BrandGold = Color(0xFFE6BD63)

private val LightColors = lightColorScheme(
    primary = BrandEmerald,
    primaryContainer = BrandEmerald.copy(alpha = 0.16f),
    onPrimaryContainer = Color(0xFF053D2E),
    secondary = BrandTeal,
    secondaryContainer = BrandTeal.copy(alpha = 0.18f),
    onSecondaryContainer = Color(0xFF04352A),
    tertiary = BrandGold,
    tertiaryContainer = BrandGold.copy(alpha = 0.2f),
    background = Color(0xFFF6F7F8),
    onBackground = Color(0xFF0F1419),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF0F1419),
    surfaceVariant = Color(0xEEF2F4),
    onSurfaceVariant = Color(0xFF5B6570),
    outline = Color(0xFFD8DEE3),
)

private val DarkColors = darkColorScheme(
    primary = BrandTeal,
    primaryContainer = BrandEmerald.copy(alpha = 0.28f),
    onPrimaryContainer = Color(0xFF03271C),
    secondary = BrandEmerald,
    secondaryContainer = BrandEmerald.copy(alpha = 0.24f),
    onSecondaryContainer = Color(0xFF03271C),
    tertiary = BrandGold,
    tertiaryContainer = BrandGold.copy(alpha = 0.22f),
    background = Color(0xFF0A0E15),
    onBackground = Color(0xFFE8EDF2),
    surface = Color(0xFF10161F),
    onSurface = Color(0xFFE8EDF2),
    surfaceVariant = Color(0xFF1B2430),
    onSurfaceVariant = Color(0xFFB6C0C9),
    outline = Color(0xFF27323D),
)

private val FollnexaTypography = Typography(
    displayLarge = TextStyle(fontWeight = FontWeight.ExtraBold, fontSize = 34.sp),
    headlineMedium = TextStyle(fontWeight = FontWeight.ExtraBold, fontSize = 26.sp),
    titleLarge = TextStyle(fontWeight = FontWeight.Bold, fontSize = 22.sp),
    titleMedium = TextStyle(fontWeight = FontWeight.Bold, fontSize = 17.sp),
    bodyLarge = TextStyle(fontSize = 16.sp),
    bodyMedium = TextStyle(fontSize = 14.sp),
    labelLarge = TextStyle(fontWeight = FontWeight.Bold, fontSize = 14.sp),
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
