export default function Message({ msg }) {
  return msg.text ? <p role="status" className={'msg ' + (msg.error ? 'error' : 'ok')}>{msg.text}</p> : null;
}
