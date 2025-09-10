import React from 'react';
import styles from './AccountPage.module.css'; // Import CSS module

const AccountPage = () => {
  // In a real app, these would be functions that interact with state and APIs
  const navigateTo = (page) => console.log(`Navigating to ${page} page`);
  const showPasswordModal = () => alert('Show password modal');
  const showDeleteModal = () => alert('Show delete modal');
  const exportUserData = () => alert('Exporting user data...');
  const logout = () => alert('Logging out...');

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button className={styles.iconBtn} onClick={() => navigateTo('main')}>
          <i className="ri-arrow-left-line"></i>
        </button>
        <h1 className={styles.headerTitle}>我的账户</h1>
        <button className={styles.iconBtn}>
          <i className="ri-settings-3-line"></i>
        </button>
      </div>

      {/* Profile Section */}
      <div className={styles.card}>
        <div className={styles.profileSection}>
          <div className={styles.avatarContainer}>
            <div className={styles.avatar}>
              <i className="ri-user-line"></i>
            </div>
            <div className={styles.avatarUpload}>
              <i className="ri-camera-line"></i>
            </div>
          </div>
          <div className={styles.profileInfo}>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>用户名</label>
              <input type="text" className={styles.formInput} defaultValue="TechUser2023" />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>电子邮箱</label>
              <input type="email" className={styles.formInput} defaultValue="user@example.com" />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>手机号码</label>
              <input type="tel" className={styles.formInput} defaultValue="138****5678" />
            </div>
            <div className={styles.memberLevel}>
              <div className={styles.levelInfo}>
                <span className={styles.levelName}>高级会员</span>
                <span>65% 到下一级</span>
              </div>
              <div className={styles.progressContainer}>
                <div className={styles.progressBar} style={{ width: '65%' }}></div>
              </div>
            </div>
            <div className={styles.accountDate}>
              账户创建日期: 2023年10月15日
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>账户统计</h2>
        <div className={styles.statsGrid}>
          {/* Stat cards */}
        </div>
        <h3 style={{ marginTop: '30px', marginBottom: '10px', color: 'rgba(255, 255, 255, 0.7)' }}>获得的徽章</h3>
        <div className={styles.badgesContainer}>
          {/* Badges */}
        </div>
      </div>

      {/* Settings Section */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>设置</h2>
        <div className={styles.settingsGrid}>
          {/* Settings items */}
        </div>
      </div>

      {/* Actions Section */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>账户操作</h2>
        <div className={styles.actionButtons}>
          <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={showPasswordModal}>
            <i className="ri-lock-password-line"></i>
            修改密码
          </button>
          <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={exportUserData}>
            <i className="ri-download-cloud-line"></i>
            导出数据
          </button>
          <button className={`${styles.btn} ${styles.btnDanger}`} onClick={showDeleteModal}>
            <i className="ri-delete-bin-line"></i>
            删除账户
          </button>
          <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={logout}>
            <i className="ri-logout-box-r-line"></i>
            退出登录
          </button>
        </div>
      </div>

      {/* Visual effects */}
      <div className={`${styles.glowEffect} ${styles.glow1}`}></div>
      <div className={`${styles.glowEffect} ${styles.glow2}`}></div>
    </div>
  );
};

export default AccountPage;
