package com.follnexa.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

@Composable
fun OnboardingScreen(onDone: () -> Unit) {
    val pages = listOf(
        "Grow with real work" to "Discover legitimate digital services: strategy, design, video, copywriting, analytics and campaigns.",
        "Order with protected points" to "Points are held securely and released only when work is approved. No fake engagement, ever.",
        "Build lasting momentum" to "Track orders, campaigns, referrals and rewards in one bilingual workspace."
    )
    var i by remember { mutableIntStateOf(0) }
    // safeDrawingPadding(): onboarding runs outside the main Scaffold on an edge-to-edge
    // activity, so the title and the Skip/Next row must stay clear of the system bars.
    Column(
        Modifier.fillMaxSize().safeDrawingPadding().padding(24.dp),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        Spacer(Modifier.height(24.dp))
        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.Start) {
            Text(pages[i].first, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
            Spacer(Modifier.height(12.dp))
            Text(pages[i].second, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            TextButton(onClick = onDone) { Text("Skip") }
            Button(onClick = { if (i < pages.lastIndex) i++ else onDone() }) {
                Text(if (i < pages.lastIndex) "Next" else "Get started")
            }
        }
    }
}
