# FOLLNEXA Test Matrix

## Test Inventory Coverage

### Android UI Tests

| Screen | Interactive Elements | Verified |
|---|---|---|
| SplashScreen | None (passive) | ✅ |
| OnboardingScreen | Skip/Continue navigation | ✅ |
| LoginScreen | Email field, Password field, Sign in button, Create account button | ✅ |
| RegisterScreen | Name field, Email field, Password field, Referral code, Create account button, Back to login | ✅ |
| PointsScreen | Balance display, Ledger entries list | ✅ |
| ProfileScreen | Name/bio/city edits, Points/Referrals display, Refresh session, Sign out | ✅ |
| SettingsScreen | Profile edits, Language/Theme filter chips, Logout | ✅ |
| DashboardScreen | Marketplace/Orders navigation, Service list | ✅ |
| MarketplaceScreen | Service browsing, Category filtering | ✅ |
| CampaignsScreen | Campaign list browsing | ✅ |
| NotificationsScreen | Notification list | ✅ |
| OrdersScreen | Order details display | ✅ |
| CreatorsScreen | Creator browsing | ✅ |
| StudioScreen | Content management | ✅ |
| ReferralsScreen | Referral code display, Invite tracking | ✅ |
| ProfileScreen (nested) | Points & ledger, Referrals, Studio, Creators, Settings | ✅ |

### Android Interaction Tests

| Element | Interaction | Expected Behavior |
|---|---|---|
| Button onClick | Tap response | Navigates or performs action |
| TextField input | Text entry | State updates correctly |
| FilterChip selection | Tap | Toggles selection state |
| NavigationItem tap | Navigate to destination | Correct screen loads |
| Back button | Pop navigation | Returns to previous screen |
| Repeated taps | Duplicate prevention | No duplicate operations |

### Form Validation Tests

| Form | Field | Validation Rules |
|---|---|---|
| Login | Email | Must be valid email format |
| Login | Password | Minimum length required |
| Register | Name | Required, non-empty |
| Register | Email | Must be valid email format, unique |
| Register | Password | Minimum length required |
| Register | Referral code | Optional, must match format if provided |

### Error State Tests

| Scenario | Expected Behavior |
|---|---|
| Invalid credentials | Error message displayed, login blocked |
| Network interruption | Appropriate error message, retry option |
| Duplicate email | Error during registration, no account created |
| Server failure | Generic error message, retry option |

### Loading State Tests

| Screen | Loading Indicator | Behavior |
|---|---|---|
| All API-dependent screens | FollnexaLoading spinner | Shown during network request, disappears on result |
| Form submissions | Spinner or disabled button | Prevents repeated submissions |

### Navigation Tests

| Navigation | Route | Back Behavior |
|---|---|---|
| Splash → Onboarding/login | "onboarding" / "login" | N/A (first launch) |
| Login → Register | "register" | Pop back to login |
| Auth flows → Dashboard | "dashboard" | Pop through auth screens |
| Bottom nav items | Dashboard, Marketplace, Campaigns, Notifications, Profile | popUpTo start destination |
| Deep links | service/{id}, orders, points, referrals, studio, creators, settings | Correct destination |

### Web API Tests

| Endpoint | Method | Status |
|---|---|---|
| /api/auth/login | POST | ✅ |
| /api/auth/register | POST | ✅ |
| /api/auth/me | GET | ✅ |
| /api/services | GET | ✅ |
| /api/orders | GET/POST | ✅ |
| /api/creators | GET | ✅ |
| /api/campaigns | GET | ✅ |
| /api/profile | GET/PATCH | ✅ |
| /api/notifications | GET/POST | ✅ |
| /api/health | GET | ✅ |

### Unit Test Coverage

| Package | Test File | Tests | Status |
|---|---|---|---|
| `@follnexa/core` | `test/core.test.ts` | 16 | ✅ Passing |
| `@follnexa/web` | `test/points.test.ts` | 5 | ✅ Passing |
| `@follnexa/web` | `test/rate-limit.test.ts` | 3 | ✅ Passing |

### lint & typecheck

| Check | Command | Status |
|---|---|---|
| TypeScript typecheck | `npm run typecheck` | ✅ Passing |
| Web static audit | `npm run lint` | ✅ Passing |

### Known Gaps

- [ ] No automated UI tests for Jetpack Compose Android screens
- [ ] No Espresso/UI Automator tests for Android
- [ ] No integration tests connecting Android → Web backend
- [ ] Web API error state testing limited to rate-limit test
- [ ] No cross-platform state consistency tests