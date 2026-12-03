package com.follnexa.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.follnexa.app.data.AppContainer
import com.follnexa.app.data.model.ReferralItem
import com.follnexa.app.ui.common.FollnexaLoading

@Composable
fun ReferralsScreen(container: AppContainer, onBack: () -> Unit) {
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var code by remember { mutableStateOf("") }
    var items by remember { mutableStateOf<List<ReferralItem>>(emptyList()) }
    var pointsEarned by remember { mutableIntStateOf(0) }

    LaunchedEffect(Unit) {
        loading = true
        container.repository.referrals().fold(
            onSuccess = { code = it.code; items = it.items; pointsEarned = it.pointsEarned },
            onFailure = { error = it.message }
        )
        loading = false
    }
    if (loading) { FollnexaLoading(); return }
    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            TextButton(onClick = onBack) { Text("Back") }
            Text("Referrals", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
            Spacer(Modifier.height(8.dp))
            Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(16.dp)) {
                Text("Your code", color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(code, style = MaterialTheme.typography.headlineSmall, color = MaterialTheme.colorScheme.primary)
                Text("Points earned: $pointsEarned")
            } }
            if (error != null) Text(error ?: "", color = MaterialTheme.colorScheme.error)
        }
        item { Text("Invitations", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
        items(items, key = { it.id }) { r ->
            Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(14.dp)) {
                Text(r.referredName.ifBlank { "Invited user" }, fontWeight = FontWeight.SemiBold)
                Text("Status: ${r.status}")
                Text("Reward: ${r.rewardReferrer}")
            } }
        }
    }
}
