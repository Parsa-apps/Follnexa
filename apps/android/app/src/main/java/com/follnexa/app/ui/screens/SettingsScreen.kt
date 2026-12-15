package com.follnexa.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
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
fun SettingsScreen(container: AppContainer, vm: AppViewModel, onBack: () -> Unit) {
    val user by vm.user.collectAsState()
    val language by vm.language.collectAsState(initial = "en")
    val theme by vm.themeMode.collectAsState(initial = "system")
    var name by remember(user?.name) { mutableStateOf(user?.name ?: "") }
    var bio by remember(user?.bio) { mutableStateOf(user?.bio ?: "") }
    var city by remember(user?.city) { mutableStateOf(user?.city ?: "") }
    var message by remember { mutableStateOf<String?>(null) }
    var messageIsError by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            TextButton(onClick = onBack) { Text("Back") }
            Text("Settings", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
            // A server failure must not be painted in the success colour.
            if (message != null) {
                Text(
                    text = message ?: "",
                    color = if (messageIsError) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.primary,
                )
            }
        }
        item {
            Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Profile", fontWeight = FontWeight.Bold)
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Name") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = bio, onValueChange = { bio = it }, label = { Text("Bio") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = city, onValueChange = { city = it }, label = { Text("City") }, modifier = Modifier.fillMaxWidth())
                Button(onClick = {
                    scope.launch {
                        container.repository.updateProfile(com.follnexa.app.data.model.ProfileUpdateRequest(name = name, bio = bio, city = city))
                            .fold(
                                onSuccess = { message = "Profile updated"; messageIsError = false; vm.refreshUser() },
                                onFailure = { message = it.message; messageIsError = true }
                            )
                    }
                }) { Text("Save profile") }
            } }
        }
        item {
            Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Preferences", fontWeight = FontWeight.Bold)
                // FlowRow: three chips on one Row overflow (and clip) at large font scale on
                // a 320dp-wide phone. Wrapping keeps every label readable.
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    FilterChip(selected = language == "en", onClick = { vm.setLanguage("en") }, label = { Text("English") })
                    FilterChip(selected = language == "fa", onClick = { vm.setLanguage("fa") }, label = { Text("فارسی") })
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
        }
        item {
            Button(onClick = { vm.logout() }, colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error)) { Text("Logout") }
        }
    }
}
