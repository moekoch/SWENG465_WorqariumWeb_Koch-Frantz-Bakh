import { normalizeFishColor } from "../fishColors.js"
import "./Profile.css"
import { useNavigate } from "react-router-dom"
import { getFishImage } from "../fishImages.js"
import { useEffect, useState } from "react"
import { api } from "../api.js"
import { useFriends } from "../friendsContext.js"
import { useSession } from "../sessionContext.js"
import blueTang from "../assets/fish/blueTang.png"
import linedButterflyfish from "../assets/fish/linedButterflyfish.png"
import moorishIdol from "../assets/fish/moorishIdol.png"
import orangeClownfish from "../assets/fish/orangeClownfish.png"
import schoolingBannerfish from "../assets/fish/schoolingBannerfish.png"

const avatarImages = {
  blueTang,
  linedButterflyfish,
  moorishIdol,
  orangeClownfish,
  schoolingBannerfish,
}

function Profile() {
  const navigate = useNavigate()
  const friends = useFriends()
  const { self } = useSession()

  // email and win/loss record come from the server
  const [account, setAccount] = useState(null)
  const [record, setRecord] = useState(null)
  useEffect(() => {
    api("/api/users/me").then(setAccount).catch(() => {})
    api("/api/games/scores/me").then(setRecord).catch(() => {})
  }, [])
  const selectedAvatar = localStorage.getItem("selectedAvatar")
  const avatarImage = avatarImages[selectedAvatar] ?? blueTang
  const avatarColor = normalizeFishColor(localStorage.getItem("selectedAvatarColor"))

  return (
    <div className="scene">
      <section
        className="card card-center profile-card"
        aria-labelledby="profile-heading"
      >
        <div className="profile-summary">
          <div className="profile-avatar-group">
            <div className="profile-avatar-preview">
              <img
                className="profile-avatar"
                src={avatarImage}
                alt="Your Avatar"
              />
              <span
                className="profile-avatar-tint"
                style={{
                  backgroundColor: avatarColor,
                  WebkitMaskImage: `url("${avatarImage}")`,
                  maskImage: `url("${avatarImage}")`,
                }}
                aria-hidden="true"
              />
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => navigate("/tank")}
            >
              Edit
            </button>
          </div>
          <div className="profile-info-group">
            <h1 id="profile-heading">{self?.username ?? "Username"}</h1>
            {account?.email && <p id="profile-subheading" className="profile-email">{account.email}</p>}
            {record?.overall?.played > 0 && (
              <p className="profile-record">
                {record.overall.wins} wins · {record.overall.losses} losses · {record.overall.draws} ties
              </p>
            )}
          </div>
        </div>
        <section className="profile-friends" aria-labelledby="friends-heading">
          <h2 id="friends-heading">Friends</h2>
          <ul className="profile-friends-list">
            {friends.map((friend) => (
              <li className="profile-friend" key={friend.id ?? friend.username}>
                <span className="profile-friend-name">
                  {friend.username} · {friend.online ? "Online" : "Offline"}
                </span>
                <img
                  className="profile-friend-avatar"
                  src={getFishImage(friend.avatarKey)}
                  alt={friend.username}
                />
              </li>
            ))}
          </ul>
        </section>
      </section>
    </div>
  )
}

export default Profile