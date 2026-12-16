// The contract's sign-out form, verbatim (c:21-25): a native POST to /users/sign_out with `_method=delete`. As in AI
// check (ai-connect/app.js:128-139), submitting clears air_jwt first and then lets the form post natively (O-6);
// `authenticity_token` goes only when the page carries a real csrf-token, which London's static page does not (B-10).
import { signOut } from '../../auth/session';
import { SIGN_OUT_PATH } from '../../config';
import { copy } from '../../copy/en';
import { Button } from '../../ui/Button';
import { readCsrfToken } from './csrfToken';
import styles from './SignOutForm.module.css';

export function SignOutForm() {
  const csrfToken = readCsrfToken();

  return (
    <form
      className={styles.form}
      method="post"
      action={SIGN_OUT_PATH}
      onSubmit={() => {
        // No preventDefault: the browser's own post is what ends the Devise session.
        signOut();
      }}
    >
      <input type="hidden" name="_method" value="delete" autoComplete="off" />
      {csrfToken !== null && (
        <input type="hidden" name="authenticity_token" value={csrfToken} autoComplete="off" />
      )}
      <Button variant="text" type="submit" className={styles.button}>
        {copy.auth.signOut}
      </Button>
    </form>
  );
}
