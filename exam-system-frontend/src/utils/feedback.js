let messageApi = null
let modalApi = null

export function bindFeedback(messageInstance, modalInstance) {
  messageApi = messageInstance
  modalApi = modalInstance
}

function notify(type) {
  return (...args) => messageApi?.[type](...args)
}

export const message = {
  success: notify('success'),
  error: notify('error'),
  warning: notify('warning'),
  info: notify('info'),
}

export const modal = {
  confirm: (options) => modalApi?.confirm(options),
}
