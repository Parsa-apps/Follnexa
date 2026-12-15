package com.follnexa.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import android.util.Patterns
import com.follnexa.app.R
import com.follnexa.app.ui.common.errorRes
import com.follnexa.app.ui.common.toErrorCode
import com.follnexa.app.ui.viewmodel.AppViewModel

/**
 * Minimum client-side validation before a request reaches the server. Mirrors the server
 * schema so the user gets an instant, localized message instead of a round-trip failure.
 *
 * Returns the string resource id of the error message, or null when the input is valid.
 */
private fun validateName(name: String): Int? =
    if (name.trim().isEmpty()) R.string.error_name_required else null

private fun validateEmail(email: String): Int? = when {
    email.trim().isEmpty() -> R.string.error_email_required
    !Patterns.EMAIL_ADDRESS.matcher(email.trim()).matches() -> R.string.error_email_invalid
    else -> null
}

/**
 * Mirrors the server register/login schema exactly: at least 8 characters with
 * at least one letter and one digit. Without the letter+digit check the client
 * lets passwords through that the server then rejects with a 422, which the
 * app maps to a generic "something went wrong" — the register screen felt
 * broken on first-run because of this mismatch.
 */
private fun validatePassword(password: String): Int? = when {
    password.length < 8 -> R.string.error_password_short
    !password.any { it.isLetter() } || !password.any { it.isDigit() } -> R.string.error_password_rule
    else -> null
}

@Composable
fun LoginScreen(vm: AppViewModel, onRegister: () -> Unit, onForgotPassword: () -> Unit) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    // Holds a string resource id; resolved in composable display only.
    var error by remember { mutableStateOf<Int?>(null) }

    // Pre-resolve validation message in composable context. Applied to `error` only after
    // the user taps Sign in (see onClick), so nothing is shown before the first submit.
    val emailErr = validateEmail(email)
    val passErr = validatePassword(password)
    val validationError: Int? = if (emailErr != null) emailErr else if (passErr != null) passErr else null

    // safeDrawingPadding(): the auth flow renders outside the main Scaffold, and the activity
    // is edge-to-edge, so without it the headline slides under the status-bar icons and the
    // last button under the gesture bar.
    Column(
        Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
        verticalArrangement = Arrangement.Center,
    ) {
        Text("Welcome back", style = MaterialTheme.typography.headlineMedium)
        Spacer(Modifier.height(8.dp))
        Text("Sign in to Follnexa", color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(24.dp))
        OutlinedTextField(
            value = email, onValueChange = { email = it },
            label = { Text("Email") }, modifier = Modifier.fillMaxWidth(),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email), singleLine = true,
        )
        Spacer(Modifier.height(12.dp))
        OutlinedTextField(
            value = password, onValueChange = { password = it },
            label = { Text("Password") }, modifier = Modifier.fillMaxWidth(),
            visualTransformation = PasswordVisualTransformation(), singleLine = true,
        )
        error?.let { resId ->
            Spacer(Modifier.height(8.dp))
            Text(text = stringResource(resId), color = MaterialTheme.colorScheme.error)
        }
        Spacer(Modifier.height(20.dp))
        Button(
            onClick = {
                loading = true; error = null
                validationError?.let { resId ->
                    error = resId; loading = false; return@Button
                }
                vm.login(email.trim(), password) { r ->
                    loading = false
                    r.fold(
                        onSuccess = { /* Login successful — FollnexaRoot switches to main shell via user state */ },
                        onFailure = { t ->
                            error = errorRes(t.toErrorCode())
                        },
                    )
                }
            },
            enabled = !loading, modifier = Modifier.fillMaxWidth(),
        ) { Text(if (loading) "Signing in…" else "Sign in") }
        Spacer(Modifier.height(12.dp))
        Row(horizontalArrangement = Arrangement.Center, modifier = Modifier.fillMaxWidth()) {
            Text("Don't have an account? ", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            TextButton(onClick = onRegister) { Text("Create an account") }
        }
        Spacer(Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.Center, modifier = Modifier.fillMaxWidth()) {
            TextButton(onClick = onForgotPassword) { Text("Forgot password?") }
        }
    }
}

@Composable
fun RegisterScreen(vm: AppViewModel, onLogin: () -> Unit) {
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var referral by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<Int?>(null) }

    val nameErr = validateName(name)
    val emailErr = validateEmail(email)
    val passErr = validatePassword(password)
    val validationError: Int? = if (nameErr != null) nameErr
    else if (emailErr != null) emailErr
    else if (passErr != null) passErr
    else null

    // safeDrawingPadding(): the auth flow renders outside the main Scaffold, and the activity
    // is edge-to-edge, so without it the headline slides under the status-bar icons and the
    // last button under the gesture bar.
    Column(
        Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
        verticalArrangement = Arrangement.Center,
    ) {
        Text("Create your account", style = MaterialTheme.typography.headlineMedium)
        Spacer(Modifier.height(24.dp))
        OutlinedTextField(
            value = name, onValueChange = { name = it },
            label = { Text("Full name") }, modifier = Modifier.fillMaxWidth(), singleLine = true,
        )
        Spacer(Modifier.height(12.dp))
        OutlinedTextField(
            value = email, onValueChange = { email = it },
            label = { Text("Email") }, modifier = Modifier.fillMaxWidth(),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email), singleLine = true,
        )
        Spacer(Modifier.height(12.dp))
        OutlinedTextField(
            value = password, onValueChange = { password = it },
            label = { Text("Password") }, modifier = Modifier.fillMaxWidth(),
            visualTransformation = PasswordVisualTransformation(), singleLine = true,
            // Same rule as the web register form and the server schema.
            supportingText = { Text(stringResource(R.string.error_password_rule)) },
        )
        Spacer(Modifier.height(12.dp))
        OutlinedTextField(
            value = referral, onValueChange = { referral = it },
            label = { Text("Referral code (optional)") }, modifier = Modifier.fillMaxWidth(), singleLine = true,
        )
        error?.let { resId ->
            Spacer(Modifier.height(8.dp))
            Text(text = stringResource(resId), color = MaterialTheme.colorScheme.error)
        }
        Spacer(Modifier.height(20.dp))
        Button(
            onClick = {
                loading = true; error = null
                validationError?.let { resId ->
                    error = resId; loading = false; return@Button
                }
                vm.register(name.trim(), email.trim(), password, referral.trim().takeIf { it.isNotEmpty() }) { r ->
                    loading = false
                    r.fold(
                        onSuccess = { /* Registration successful — session active, FollnexaRoot switches shell */ },
                        onFailure = { t ->
                            error = errorRes(t.toErrorCode())
                        },
                    )
                }
            },
            enabled = !loading, modifier = Modifier.fillMaxWidth(),
        ) { Text(if (loading) "Creating…" else "Create account") }
        Spacer(Modifier.height(12.dp))
        Row(horizontalArrangement = Arrangement.Center, modifier = Modifier.fillMaxWidth()) {
            Text("Already have an account? ", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            TextButton(onClick = onLogin) { Text("Sign in") }
        }
    }
}

@Composable
fun ForgotPasswordScreen(vm: AppViewModel, onBack: () -> Unit) {
    var email by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<Int?>(null) }
    var sent by remember { mutableStateOf(false) }

    val emailErr = validateEmail(email)
    val validationError: Int? = if (emailErr != null) emailErr else null

    // safeDrawingPadding(): the auth flow renders outside the main Scaffold, and the activity
    // is edge-to-edge, so without it the headline slides under the status-bar icons and the
    // last button under the gesture bar.
    Column(
        Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
        verticalArrangement = Arrangement.Center,
    ) {
        Text("Forgot password", style = MaterialTheme.typography.headlineMedium)
        Spacer(Modifier.height(8.dp))
        Text("Enter your email and we will send a reset link.", color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(24.dp))
        OutlinedTextField(
            value = email, onValueChange = { email = it },
            label = { Text("Email") }, modifier = Modifier.fillMaxWidth(),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email), singleLine = true,
        )
        error?.let { resId ->
            Spacer(Modifier.height(8.dp))
            Text(text = stringResource(resId), color = MaterialTheme.colorScheme.error)
        }
        sent?.let {
            Spacer(Modifier.height(12.dp))
            Text("If an account exists for this email, a reset link has been sent.",
                style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.primary)
        }
        Spacer(Modifier.height(20.dp))
        Button(
            onClick = {
                loading = true; error = null
                validationError?.let { resId ->
                    error = resId; loading = false; return@Button
                }
                vm.forgotPassword(email.trim()) { r ->
                    loading = false
                    r.fold(
                        onSuccess = { sent = true },
                        onFailure = { t -> error = errorRes(t.toErrorCode()) },
                    )
                }
            },
            enabled = !loading && !sent, modifier = Modifier.fillMaxWidth(),
        ) { Text(if (loading) "Sending…" else "Send reset link") }
        Spacer(Modifier.height(12.dp))
        Button(onClick = onBack, modifier = Modifier.fillMaxWidth()) { Text("Back to sign in") }
    }
}

@Composable
fun ResetPasswordScreen(vm: AppViewModel, token: String, onBack: () -> Unit) {
    var password by remember { mutableStateOf("") }
    var confirm by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<Int?>(null) }
    var reset by remember { mutableStateOf(false) }

    val passErr = validatePassword(password)
    val validationError: Int? = if (passErr != null) passErr else null

    // safeDrawingPadding(): the auth flow renders outside the main Scaffold, and the activity
    // is edge-to-edge, so without it the headline slides under the status-bar icons and the
    // last button under the gesture bar.
    Column(
        Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
        verticalArrangement = Arrangement.Center,
    ) {
        Text("Reset password", style = MaterialTheme.typography.headlineMedium)
        Spacer(Modifier.height(8.dp))
        Text("Choose a new password for your account.", color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(24.dp))
        OutlinedTextField(
            value = password, onValueChange = { password = it },
            label = { Text("New password") }, modifier = Modifier.fillMaxWidth(),
            visualTransformation = PasswordVisualTransformation(), singleLine = true,
        )
        Spacer(Modifier.height(12.dp))
        OutlinedTextField(
            value = confirm, onValueChange = { confirm = it },
            label = { Text("Confirm password") }, modifier = Modifier.fillMaxWidth(),
            visualTransformation = PasswordVisualTransformation(), singleLine = true,
        )
        val mismatchError: Int? = if (password != confirm) R.string.error_password_mismatch else null
        (error ?: mismatchError)?.let { resId ->
            Spacer(Modifier.height(8.dp))
            Text(text = stringResource(resId), color = MaterialTheme.colorScheme.error)
        }
        reset?.let {
            Spacer(Modifier.height(12.dp))
            Text("Password reset successfully. You can sign in now.",
                style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.primary)
        }
        Spacer(Modifier.height(20.dp))
        Button(
            onClick = {
                loading = true; error = null
                (validationError ?: mismatchError)?.let { resId ->
                    error = resId; loading = false; return@Button
                }
                vm.resetPassword(token, password) { r ->
                    loading = false
                    r.fold(
                        onSuccess = { reset = true },
                        onFailure = { t -> error = errorRes(t.toErrorCode()) },
                    )
                }
            },
            enabled = !loading && !reset, modifier = Modifier.fillMaxWidth(),
        ) { Text(if (loading) "Resetting…" else "Reset password") }
        Spacer(Modifier.height(12.dp))
        Button(onClick = onBack, modifier = Modifier.fillMaxWidth()) { Text("Back to sign in") }
    }
}
