import { Helmet } from 'react-helmet-async'
import { StormEventView } from '../sections/engineering'

export default function SizingCalculator() {
  return (
    <>
      <Helmet>
        <title>Storm Event | Stormwater Engineering</title>
        <meta name="description" content="Configure storm event parameters for stormwater system design" />
      </Helmet>

      <StormEventView />
    </>
  )
}
