import { Helmet } from 'react-helmet-async'
import { ProductConfigView } from '../sections/engineering'

export default function ProductConfig() {
  return (
    <>
      <Helmet>
        <title>Product Configuration | Stormwater Engineering</title>
        <meta name="description" content="Configure product specifications for stormwater system design" />
      </Helmet>

      <ProductConfigView />
    </>
  )
}
