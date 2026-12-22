import { t } from '@/shared/i18n';

/** Business Stories B2 «استطلاع» (Arabic only for now, kept for translation). */
export const POLL_TEXT = {
  button: t('bstories.polls.button'),
  chip: (question: string) => t('bstories.polls.chip', { question }),
  editorTitle: t('bstories.polls.editorTitle'),
  question: t('bstories.polls.question'),
  questionPlaceholder: t('bstories.polls.questionPlaceholder'),
  option: (n: number) => t('bstories.polls.option', { n }),
  optionPlaceholder: t('bstories.polls.optionPlaceholder'),
  addOption: t('bstories.polls.addOption'),
  removeOption: t('bstories.polls.removeOption'),
  showResults: t('bstories.polls.showResults'),
  showResultsHint: t('bstories.polls.showResultsHint'),
  save: t('bstories.polls.save'),
  remove: t('bstories.polls.remove'),
  voted: t('bstories.polls.voted'),
  hiddenResults: t('bstories.polls.hiddenResults'),
  failed: t('bstories.polls.failed'),
  votes: (n: number) => t('bstories.polls.votes', { count: n }),
  showVoters: t('bstories.polls.showVoters'),
  votersTitle: t('bstories.polls.votersTitle'),
  noVoters: t('bstories.polls.noVoters'),
  votersFailed: t('bstories.polls.votersFailed'),
  retry: t('bstories.polls.retry'),
};
