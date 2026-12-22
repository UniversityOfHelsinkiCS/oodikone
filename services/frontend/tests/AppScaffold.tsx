import { useState, type ReactNode } from 'react'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router'

import { Layout } from '@/components/App'
import { store } from '@/redux'

/** Sets the url parameters (i.e. ...?years=2021) so that mount(<story>)
 * doesn't need props
 */
const useInitialSearch = (search?: string) =>
  useState(() => {
    if (search) window.history.replaceState(null, '', `/?${search}`)
  })

export const AppScaffold = ({ children, search }: { children: ReactNode; search?: string }) => {
  useInitialSearch(search)
  return (
    <Provider store={store}>
      <BrowserRouter basename="">
        <Layout>{children}</Layout>
      </BrowserRouter>
    </Provider>
  )
}
