package com.follnexa.app.ui.viewmodel

sealed class UiState<out T> {
    data object Loading : UiState<Nothing>()
    data class Success<T>(val data: T) : UiState<T>()
    data class Error(val code: String? = null, val message: String? = null) : UiState<Nothing>()
}
