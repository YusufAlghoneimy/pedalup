import * as Menu from '@radix-ui/react-select'
import './Select.css'

/*
  The app's dropdown, used instead of the browser's plain <select>. Built on Radix Select
  (github.com/radix-ui/primitives, MIT), which handles the keyboard, screen readers and
  phones. Like a Mac menu, it opens with the picked option right on top of the button,
  marked with a tick.

  <Select
    value={stationId}                        // the picked value, '' for none
    onChange={(value) => setStationId(value)}
    options={[{ value: '', label: 'All stations' }, { value: '3', label: 'Dorms' }]}
    placeholder="Pick a station"            // shown while nothing is picked
    disabled={false}
    label="Station"                          // read out by screen readers
  />
*/

// Radix does not allow '' as an option value, so '' travels as this inside the menu
const EMPTY = '__empty__'
const inside = (value) => (value === '' ? EMPTY : String(value))
const outside = (value) => (value === EMPTY ? '' : value)

export default function Select({ value, onChange, options, placeholder = 'Pick one', disabled = false, label }) {
  const known = options.some((option) => String(option.value) === String(value))
  return (
    <Menu.Root value={known ? inside(value) : undefined} onValueChange={(next) => onChange(outside(next))} disabled={disabled}>
      <Menu.Trigger className="select" aria-label={label}>
        <Menu.Value placeholder={placeholder} />
        <Menu.Icon className="select__arrow" aria-hidden="true">
          <svg width="12" height="16" viewBox="0 0 12 16"><path d="M2 6l4-4 4 4M2 10l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </Menu.Icon>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="select__menu" position="item-aligned">
          <Menu.Viewport>
            {options.map((option) => (
              <Menu.Item key={inside(option.value)} value={inside(option.value)} disabled={option.disabled} className="select__item">
                <Menu.ItemIndicator className="select__tick" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7.5l3.2 3.2L12 3.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </Menu.ItemIndicator>
                <Menu.ItemText>{option.label}</Menu.ItemText>
              </Menu.Item>
            ))}
          </Menu.Viewport>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
