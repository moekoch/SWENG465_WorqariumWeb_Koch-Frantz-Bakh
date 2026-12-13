/* http://localhost:5678
$env:TEST_USER = "your-test-username"
$env:TEST_PASS = "your-test-password"
npx unlighthouse --desktop --urls "/,/register,/map,/tank,/shop,/profile,/settings,/library,/games,/blackjack,/go-fish,/spades,/bot-query,/blackjack/challenge,/go-fish/challenge,/spades/challenge"
*/

export default {
  site: 'http://localhost:5173',
  cache: false,
  puppeteerClusterOptions: { concurrency: 1, maxConcurrency: 1 },
  lighthouseOptions: { disableStorageReset: true },
  hooks: {
    async authenticate(page) {
      const res = await fetch('http://localhost:3000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: process.env.TEST_USER, password: process.env.TEST_PASS }),
      })
      const { token } = await res.json().catch(() => ({}))
      if (!token) throw new Error('Login failed. Check TEST_USER and TEST_PASS.')
      await page.goto('http://localhost:5173/')
      await page.evaluate((t) => localStorage.setItem('token', t), token)
    },
  },
}
