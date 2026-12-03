package com.follnexa.app.data

import android.content.Context
import com.follnexa.app.data.api.ApiClient
import com.follnexa.app.data.api.FollnexaApi
import com.follnexa.app.data.prefs.AppPreferences
import com.follnexa.app.data.repository.FollnexaRepository
import com.follnexa.app.data.session.SessionManager
import com.follnexa.app.data.session.TokenStore

class AppContainer(context: Context) {
    val tokenStore = TokenStore(context)
    val preferences = AppPreferences(context)
    val api: FollnexaApi = ApiClient.create(tokenStore)
    val sessionManager = SessionManager(tokenStore, api)
    val repository = FollnexaRepository(api, tokenStore)
}
