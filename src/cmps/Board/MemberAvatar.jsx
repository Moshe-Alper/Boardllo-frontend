// A member's photo, or the first letter of their name. size: 'small' (default) or 'large'
export function MemberAvatar({ member, size }) {
  const className = `avatar ${size === 'large' ? 'large' : ''}`
  if (member?.imgUrl) {
    return <img className={className} src={member.imgUrl} alt={member.fullname} title={member.fullname} />
  }
  return (
    <span className={`${className} initial`} title={member?.fullname}>
      {member?.fullname?.charAt(0).toUpperCase() || '?'}
    </span>
  )
}
