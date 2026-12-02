import { InviteError } from '../../cloud/worlds'
import { PersonalSpacesError } from '../../personal-spaces/errors'

/** What to tell a player about an invitation that could not be used: the invitation screen and the start menu. */
export function describeInviteError(error: unknown): { title: string; message: string } {
  if (error instanceof InviteError) {
    if (error.problem === 'expired') return { title: 'This invitation has expired', message: 'Ask the town owner for a new one.' }
    if (error.problem === 'full') return { title: 'This town is full', message: error.message }
    return { title: "This invitation doesn't work", message: 'It may have been revoked or mistyped. Ask the town owner for a new one.' }
  }
  return { title: "Couldn't open the invitation", message: error instanceof PersonalSpacesError ? error.message : 'Please try again.' }
}
