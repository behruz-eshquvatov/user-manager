import { useId, useRef } from 'react'
import { LogOut } from 'lucide-react'

export default function SignOutButton({ onSignOut }) {
  const dialog = useRef(null)
  const titleId = useId()
  const descriptionId = useId()

  function confirmSignOut() {
    dialog.current.close()
    onSignOut()
  }

  return (
    <>
      <button className="text-button" onClick={() => dialog.current.showModal()}>
        <LogOut size={17} />Sign out
      </button>
      <dialog className="signout-dialog" ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId}>
        <div className="signout-dialog-icon"><LogOut size={23} /></div>
        <h2 id={titleId}>Sign out of The App?</h2>
        <p id={descriptionId}>You’ll need to sign in again to manage users.</p>
        <div className="signout-dialog-actions">
          <button className="cancel-button" type="button" onClick={() => dialog.current.close()} autoFocus>Cancel</button>
          <button className="primary-button" type="button" onClick={confirmSignOut}>Sign out</button>
        </div>
      </dialog>
    </>
  )
}
