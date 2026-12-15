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
import com.follnexa.app.data.model.NotificationItem
import com.follnexa.app.ui.common.FollnexaLoading
import kotlinx.coroutines.launch

@Composable
fun NotificationsScreen(container: AppContainer) {
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var items by remember { mutableStateOf<List<NotificationItem>>(emptyList()) }
    val scope = rememberCoroutineScope()
    fun load() { scope.launch {
        loading = true; error = null
        container.repository.notifications().fold(onSuccess = { items = it.notifications }, onFailure = { error = it.message })
        loading = false
    } }
    LaunchedEffect(Unit) { load() }
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text("Notifications", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
            TextButton(onClick = { scope.launch { container.repository.markAllNotificationsRead(); load(); container.sessionManager.refreshUser() } }) { Text("Mark all read") }
        }
        Spacer(Modifier.height(12.dp))
        when {
            loading -> FollnexaLoading()
            error != null -> Text(error ?: "Unknown error", color = MaterialTheme.colorScheme.error)
            items.isEmpty() -> Text("You're all caught up.", color = MaterialTheme.colorScheme.onSurfaceVariant)
            else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                items(items, key = { it.id }) { n ->
                    Card(Modifier.fillMaxWidth(), colors = if (n.isRead) CardDefaults.cardColors() else CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.15f))) {
                        Column(Modifier.padding(16.dp)) {
                            Text(n.title, fontWeight = FontWeight.SemiBold)
                            Spacer(Modifier.height(4.dp))
                            Text(n.body, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            if (!n.isRead) TextButton(onClick = { scope.launch { container.repository.markNotificationRead(n.id); load(); container.sessionManager.refreshUser() } }) { Text("Mark read") }
                        }
                    }
                }
            }
        }
    }
}
