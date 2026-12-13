/**
 * One thing the person probably does not know about this session.
 *
 * `tag` says where the cost lands: "heads up" is about what happened in this
 * session and lands soon; "you should know" is about how the thing works and
 * lands later. `topic` is the stable handle for "I already know this" and for
 * spotting the same note twice; `learn` is its one-sentence form.
 *
 * The note has two lengths, both written by the observer in one reply:
 * `body` is what the card shows, `detail` is the fuller version `more`
 * repaints with — no second model call.
 */
export type HeadsUpTag = 'heads up' | 'you should know'

export type HeadsUpNote = {
  id: string
  tag: HeadsUpTag
  topic: string
  learn: string
  title: string
  body: string
  detail?: string
  at: number
  isDismissed: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'heads-up': {
      notes: Shaped<HeadsUpNote[]>
      isReviewing: boolean
      isRewriting: boolean
      expanded: boolean
    }
  }
}
