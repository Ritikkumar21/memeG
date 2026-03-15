import MemeGenerator from './components/MemeGenerator'

function App() {
  return (
    <div className="app-container">
      <header className="header">
        <h1>Meme Studio</h1>
        <p>Create stunning memes with dynamic text overlays</p>
      </header>
      <main>
        <MemeGenerator />
      </main>
    </div>
  )
}

export default App
