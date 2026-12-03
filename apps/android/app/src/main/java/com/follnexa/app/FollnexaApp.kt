package com.follnexa.app

import android.app.Application
import com.follnexa.app.data.AppContainer

class FollnexaApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}
