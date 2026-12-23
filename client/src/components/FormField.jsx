import { useState } from 'react'
import { Eye, EyeOff, Mail, UserRound, BriefcaseBusiness, Building2 } from 'lucide-react'

export default function FormField({ label, name, type = 'text', ...props }) {
  const [visible, setVisible] = useState(false)
  const password = type === 'password'
  const Icon = { email: Mail, position: BriefcaseBusiness, company: Building2 }[name] || UserRound

  return (
    <div className="form-field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={password && visible ? 'text' : type} {...props} />
      {password ? (
        <button className="field-action" type="button" onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}
          title={visible ? 'Hide password' : 'Show password'}>
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      ) : <Icon className="field-icon" size={17} aria-hidden="true" />}
    </div>
  )
}
