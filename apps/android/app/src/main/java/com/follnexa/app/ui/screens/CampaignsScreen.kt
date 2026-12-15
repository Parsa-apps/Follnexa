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
import com.follnexa.app.data.model.CampaignSummary
import com.follnexa.app.ui.common.FollnexaLoading

@Composable
fun CampaignsScreen(container: AppContainer) {
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var items by remember { mutableStateOf<List<CampaignSummary>>(emptyList()) }
    LaunchedEffect(Unit) {
        container.repository.campaigns().fold(onSuccess = { items = it.items }, onFailure = { error = it.message })
        loading = false
    }
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("Campaigns", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
        Spacer(Modifier.height(12.dp))
        when {
            loading -> FollnexaLoading()
            error != null -> Text(error ?: "Unknown error", color = MaterialTheme.colorScheme.error)
            items.isEmpty() -> Text("No campaigns available.", color = MaterialTheme.colorScheme.onSurfaceVariant)
            else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                items(items, key = { it.id }) { c ->
                    Card(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(16.dp)) {
                            Text(c.title, fontWeight = FontWeight.SemiBold)
                            Text(c.brandName, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(4.dp))
                            Text(c.description, maxLines = 2, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(8.dp))
                            Text("${c.budgetPoints} pts · ${c.status}", color = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
        }
    }
}
