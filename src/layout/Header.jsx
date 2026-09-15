import config from '@/utils/config'

const Header = () => {
  return (
    <header>
      <h1>{config.app.name}</h1>
      {/* TODO: Add navigation, auth buttons, etc. */}
    </header>
  )
}

export default Header
