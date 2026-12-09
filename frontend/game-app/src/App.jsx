import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { UserProvider } from './context/UserContext'
import Dashboard from './pages/Dashboard'
import AppGuard from './components/AppGuard'
import Login from './pages/Login'
import { readToken } from './api/token'
import { LanguageProvider } from './i18n/LanguageContext'

// The pages are downloaded only when they are opened (code splitting):
// the first load downloads only the code of the Login page or of the Home, not of the whole app.
// Login and Dashboard stay in the main file: they are the first pages people see.
const HowToPlay = lazy(() => import('./pages/HowToPlay'))
const ChooseRandomDeck = lazy(() => import('./pages/ChooseRandomDeck'))
const SearchOpponent = lazy(() => import('./pages/SearchOpponent'))
const Match = lazy(() => import('./pages/Match'))
const MatchDetails = lazy(() => import('./pages/MatchDetails'))
const Replay = lazy(() => import('./pages/Replay'))
const ChooseFriend = lazy(() => import('./pages/ChooseFriend'))
const ChooseChallengeDeck = lazy(() => import('./pages/ChooseChallengeDeck'))
const ChallengeWaiting = lazy(() => import('./pages/ChallengeWaiting'))
const Collection = lazy(() => import('./pages/Collection'))
const CardDetail = lazy(() => import('./pages/CardDetail'))
const Packs = lazy(() => import('./pages/Packs'))
const Decks = lazy(() => import('./pages/Decks'))
const NewDeck = lazy(() => import('./pages/NewDeck'))
const DeckEditor = lazy(() => import('./pages/DeckEditor'))
const Trades = lazy(() => import('./pages/Trades'))
const NewProposal = lazy(() => import('./pages/NewProposal'))
const ConfirmTrade = lazy(() => import('./pages/ConfirmTrade'))
const Friends = lazy(() => import('./pages/Friends'))
const Requests = lazy(() => import('./pages/Requests'))
const AcceptChallenge = lazy(() => import('./pages/AcceptChallenge'))
const Shop = lazy(() => import('./pages/Shop'))
const Profile = lazy(() => import('./pages/Profile'))
const ChangePassword = lazy(() => import('./pages/ChangePassword'))
const AccountData = lazy(() => import('./pages/AccountData'))
const Language = lazy(() => import('./pages/Language'))
const EchoTrials = lazy(() => import('./pages/EchoTrials'))
const MatchHistory = lazy(() => import('./pages/MatchHistory'))
const FirstLogin = lazy(() => import('./pages/FirstLogin'))
const ComingSoonPage = lazy(() => import('./pages/ComingSoonPage'))
const Register = lazy(() => import('./pages/Register'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'))

/**
 * The whole app: the router decides which page to show for every address.
 *   /login, /register, /verify-email and the password pages → open to everybody
 *   every other address  → only for logged users (see LoggedApp)
 *
 * @returns {JSX.Element}
 */
export default function App() {
  return (
    // BrowserRouter: reads the address in the browser bar
    // LanguageProvider: gives the t() function (translations) to every page
    <LanguageProvider>
    <BrowserRouter>
      {/* Suspense: while the code of a page is downloading, nothing is shown (it takes a moment) */}
      <Suspense fallback={null}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        {/* "/*" = any other address: it goes to the logged part of the app */}
        <Route path="/*" element={<LoggedApp />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
    </LanguageProvider>
  )
}

/**
 * The part of the app for logged users.
 * No token → straight to the Login page.
 * With a token: UserProvider downloads the user data ONCE, AppGuard checks network,
 * server and first login, then Routes shows the right page.
 *
 * @returns {JSX.Element}
 */
function LoggedApp() {
  if (!readToken()) return <Navigate to="/login" replace />

  return (
    <UserProvider>
      <AppGuard>
        {/* Routes: "if the address is X, show page Y". ":id" = variable part: /match/42, /match/43... */}
        <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/play" element={<HowToPlay />} />
          <Route path="/play/random" element={<ChooseRandomDeck />} />
          <Route path="/play/search/:id" element={<SearchOpponent />} />
          <Route path="/play/friend" element={<ChooseFriend />} />
          <Route path="/play/friend/:userId" element={<ChooseChallengeDeck />} />
          <Route path="/challenge/:id" element={<ChallengeWaiting />} />
          {/* ":id" = variable part: /match/42, /match/43... */}
          <Route path="/match/:id" element={<Match />} />
          <Route path="/match/:id/details" element={<MatchDetails />} />
          <Route path="/match/:id/battle" element={<Replay way="battle" />} />
          <Route path="/match/:id/replay" element={<Replay way="replay" />} />
          <Route path="/collection" element={<Collection />} />
          <Route path="/collection/card/:id" element={<CardDetail />} />
          <Route path="/collection/packs" element={<Packs />} />
          <Route path="/collection/decks" element={<Decks />} />
          <Route path="/collection/decks/new" element={<NewDeck />} />
          <Route path="/collection/decks/new/cards" element={<DeckEditor />} />
          <Route path="/collection/decks/:id" element={<DeckEditor />} />
          <Route path="/trades" element={<Trades />} />
          <Route path="/trades/new" element={<NewProposal />} />
          <Route path="/trades/:id" element={<ConfirmTrade />} />
          <Route path="/friends" element={<Friends />} />
          <Route path="/requests" element={<Requests />} />
          <Route path="/requests/:id/deck" element={<AcceptChallenge />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/data" element={<AccountData />} />
          <Route path="/profile/password" element={<ChangePassword />} />
          <Route path="/profile/language" element={<Language />} />
          <Route path="/missions" element={<EchoTrials />} />
          <Route path="/history" element={<MatchHistory />} />
          <Route path="/welcome" element={<FirstLogin />} />
          {/* "*" = any other address */}
          <Route path="*" element={<ComingSoonPage />} />
        </Routes>
        </Suspense>
      </AppGuard>
    </UserProvider>
  )
}
