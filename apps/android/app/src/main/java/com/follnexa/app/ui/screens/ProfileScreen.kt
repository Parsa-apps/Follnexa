package com.follnexa.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.follnexa.app.data.AppContainer
import com.follnexa.app.ui.viewmodel.AppViewModel
import kotlinx.coroutines.launch

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProfileScreen(
    container: AppContainer,
    vm: AppViewModel,
    onOpenPoints: () -> Unit = {},
    onOpenReferrals: () -> Unit = {},
    onOpenStudio: () -> Unit = {},
    onOpenCreators: () -> Unit = {},
    onOpenSettings: () -> Unit = {},
) {
    val user by container.sessionManager.user.collectAsState()
    val lang by vm.language.collectAsState(initial = "fa")
    val theme by vm.themeMode.collectAsState(initial = "system")
    val scope = rememberCoroutineScope()
    var points by remember { mutableStateOf<Int?>(null) }
    var refCode by remember { mutableStateOf<String?>(null) }
    var msg by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(Unit) {
        container.repository.points().fold(
            onSuccess = { points = it.balance },
            onFailure = { /* handle error silently; state persists */ }
        )
        container.repository.referrals().fold(
            onSuccess = { refCode = it.code },
            onFailure = { /* handle error silently; state persists */ }
        )
    }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Profile & Settings", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
        Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(16.dp)) {
            Text(user?.name ?: "", fontWeight = FontWeight.SemiBold)
            Text(user?.email ?: "", color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text("Role: ${user?.role ?: "member"}")
            Text("Points: ${points ?: user?.pointsBalance ?: 0}", color = MaterialTheme.colorScheme.primary)
            if (refCode != null) Text("Referral code: $refCode")
        } }
        Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Preferences", fontWeight = FontWeight.SemiBold)
            // FlowRow instead of Row: the three theme chips clip on narrow screens / large
            // font scale when forced onto a single line.
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                FilterChip(selected = lang == "fa", onClick = { vm.setLanguage("fa") }, label = { Text("فارسی") })
                FilterChip(selected = lang == "en", onClick = { vm.setLanguage("en") }, label = { Text("English") })
            }
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                FilterChip(selected = theme == "system", onClick = { vm.setThemeMode("system") }, label = { Text("System") })
                FilterChip(selected = theme == "light", onClick = { vm.setThemeMode("light") }, label = { Text("Light") })
                FilterChip(selected = theme == "dark", onClick = { vm.setThemeMode("dark") }, label = { Text("Dark") })
            }
        } }
        if (msg != null) Text(msg ?: "", color = MaterialTheme.colorScheme.primary)
        Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Workspace", fontWeight = FontWeight.SemiBold)
            OutlinedButton(onClick = onOpenPoints, modifier = Modifier.fillMaxWidth()) { Text("Points & ledger") }
            OutlinedButton(onClick = onOpenReferrals, modifier = Modifier.fillMaxWidth()) { Text("Referrals") }
            OutlinedButton(onClick = onOpenStudio, modifier = Modifier.fillMaxWidth()) { Text("Content Studio") }
            OutlinedButton(onClick = onOpenCreators, modifier = Modifier.fillMaxWidth()) { Text("Creators") }
            OutlinedButton(onClick = onOpenSettings, modifier = Modifier.fillMaxWidth()) { Text("Settings") }
        } }
        Button(onClick = { scope.launch { container.sessionManager.refreshUser(); msg = "Profile refreshed." } }, modifier = Modifier.fillMaxWidth()) { Text("Refresh session") }
        OutlinedButton(onClick = { vm.logout() }, modifier = Modifier.fillMaxWidth(), colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error)) { Text("Sign out") }
    }
}
