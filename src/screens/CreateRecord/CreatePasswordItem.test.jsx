import { i18n } from '@lingui/core'
import { I18nProvider } from '@lingui/react'
import { fireEvent, render, within } from '@testing-library/react-native'

import { CreatePasswordItem } from './CreatePasswordItem'
import messages from '../../locales/en/messages'
import { markHistoryUsed } from '../../utils/passwordGeneratorHistory'

i18n.load('en', messages)
i18n.activate('en')

const mockGoBack = jest.fn()
const mockCopyToClipboard = jest.fn()

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: mockGoBack }),
  useFocusEffect: () => {}
}))

jest.mock('lockwright-lib-vault', () => ({
  useRecords: () => ({ data: [] })
}))

jest.mock('lockwright-lib-utils/password-check', () => ({
  checkPasswordStrength: () => ({ type: 'safe' }),
  checkPassphraseStrength: () => ({ type: 'safe' })
}))

jest.mock('lockwright-lib-utils/password-generator', () => ({
  generatePassword: () => 'Shown-Pw-1',
  generatePassphrase: () => ['shown', 'phrase']
}))

jest.mock('lockwright-lib-ui-react-native-components', () => {
  const RN = require('react-native')
  const Text = ({ children }) => <RN.Text>{children}</RN.Text>
  return {
    Button: ({ children, onClick, testID, ...props }) => (
      <RN.Pressable testID={props['data-testid'] ?? testID} onPress={onClick}>
        <RN.Text>{children}</RN.Text>
      </RN.Pressable>
    ),
    PasswordIndicator: () => null,
    Radio: () => null,
    Slider: () => null,
    ToggleSwitch: () => null,
    Text,
    Title: Text,
    rawTokens: new Proxy({}, { get: () => 0 }),
    useTheme: () => ({
      theme: { colors: new Proxy({}, { get: () => '#000' }) }
    })
  }
})

jest.mock('lockwright-lib-ui-react-native-components/icons', () => ({
  ContentCopy: () => null
}))

jest.mock('react-strict-dom', () => ({
  css: { create: (styles) => styles }
}))

jest.mock('../../containers/Layout', () => ({
  Layout: ({ header, children, footer }) => {
    const { View } = require('react-native')
    return (
      <View>
        {header}
        <View testID="layout-content">{children}</View>
        {footer ? <View testID="layout-footer">{footer}</View> : null}
      </View>
    )
  }
}))

jest.mock('../../containers/ScreenHeader', () => ({
  ScreenHeader: ({ centerSlot }) => centerSlot
}))

jest.mock('../../containers/ScreenHeader/BackScreenHeader', () => ({
  BackScreenHeader: () => null
}))

jest.mock('../../hooks/useCopyToClipboard', () => ({
  useCopyToClipboard: () => ({ copyToClipboard: mockCopyToClipboard })
}))

jest.mock('../../utils/passwordGeneratorHistory', () => ({
  appendHistory: jest.fn(() => Promise.resolve([])),
  clearHistory: jest.fn(() => Promise.resolve([])),
  historyEntryLabels: () => [],
  loadHistory: jest.fn(() => Promise.resolve([])),
  markHistoryUsed: jest.fn(() => Promise.resolve())
}))

jest.mock('../../utils/passwordGeneratorPrefs', () => ({
  DEFAULT_CHARACTER_COUNT: 20,
  loadLastCharacterCount: () => Promise.resolve(20),
  saveLastCharacterCount: () => Promise.resolve()
}))

const renderItem = (params) =>
  render(
    <I18nProvider i18n={i18n}>
      <CreatePasswordItem route={{ params }} />
    </I18nProvider>
  )

describe('CreatePasswordItem', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('puts Generate and Copy in the caption row on the Generator tab, with no footer', () => {
    const screen = renderItem({ hideBack: true })

    const caption = screen.getByTestId('password-generator-caption')
    expect(within(caption).getByText('Generated Password')).toBeTruthy()
    expect(
      within(caption).getByTestId('password-generator-generate')
    ).toBeTruthy()
    expect(within(caption).getByTestId('password-generator-copy')).toBeTruthy()
    expect(screen.queryByTestId('layout-footer')).toBeNull()
    expect(screen.queryByText('Copy Password')).toBeNull()

    fireEvent.press(screen.getByTestId('password-generator-copy'))

    expect(mockCopyToClipboard).toHaveBeenCalledWith('Shown-Pw-1')
    expect(markHistoryUsed).not.toHaveBeenCalled()
  })

  it('keeps only Use Password in the footer when inserting', () => {
    const onPasswordInsert = jest.fn()
    const screen = renderItem({
      onPasswordInsert,
      historyContext: { contextLabel: 'github.com', contextKind: 'site' }
    })

    const caption = screen.getByTestId('password-generator-caption')
    expect(
      within(caption).getByTestId('password-generator-generate')
    ).toBeTruthy()
    expect(within(caption).getByTestId('password-generator-copy')).toBeTruthy()

    const footer = screen.getByTestId('layout-footer')
    expect(within(footer).getByText('Use Password')).toBeTruthy()
    expect(
      within(footer).queryByTestId('password-generator-generate')
    ).toBeNull()
    expect(within(footer).queryByTestId('password-generator-copy')).toBeNull()

    fireEvent.press(within(footer).getByText('Use Password'))

    expect(onPasswordInsert).toHaveBeenCalledWith('Shown-Pw-1')
    expect(mockGoBack).toHaveBeenCalled()
    expect(markHistoryUsed).toHaveBeenCalledWith('Shown-Pw-1', {
      contextLabel: 'github.com',
      contextKind: 'site'
    })
    expect(mockCopyToClipboard).not.toHaveBeenCalled()
  })
})
