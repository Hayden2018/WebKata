import React, { Suspense } from 'react'
import ReactDOM from 'react-dom'
import Loading from './loading'
const App = React.lazy(() => import('./App'))

ReactDOM.render(
    <React.StrictMode>
        <Suspense fallback={<Loading />}>
            <App />
        </Suspense>
    </React.StrictMode>,
    document.getElementById('root'),
)
