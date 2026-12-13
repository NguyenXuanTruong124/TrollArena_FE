import config from '@/utils/config'

const Header = () => {
  return (
    <header>
      <h1>{config.app.name}</h1>
    </header>
  )
}

export default Header
