const cloud = require('wx-server-sdk');
cloud.init({ env: 'cloud1-d1gfywo3rafd50991' });
const db = cloud.database();

exports.main = async (event, context) => {
  // 查找状态为 pending 且创建时间超过2小时的记录
  // 测试期间，为了能马上看到效果，你可以把下面的 2 * 60 * 60 * 1000 (2小时) 改成 1 * 60 * 1000 (1分钟)
  const waitTime = 2 * 60 * 60 * 1000;
  const targetTime = new Date(Date.now() - waitTime);

  const _ = db.command;
  try {
    const { data: records } = await db.collection('diet_records').where({
      status: 'pending',
      createdAt: _.lte(targetTime)
    }).get();

    for (const record of records) {
      try {
        await cloud.openapi.subscribeMessage.send({
          touser: record._openid,
          page: 'pages/index/index?action=feedback',
          templateId: 'DbBHB1jvLwT6sE_Kt94T8awVupaKk9g8h_4cnct8EBQ',
          data: {
            thing24: { value: '精力账本' }, 
            thing25: { value: record.food.length > 20 ? record.food.substring(0, 17) + '...' : record.food }, 
            phrase17: { value: '待感受打卡' }, 
            thing9: { value: '已经过去2小时啦，快来结算这笔精力账单吧！' } 
          }
        });
        
        // 发送成功后，标记为已通知，防止重复发送
        await db.collection('diet_records').doc(record._id).update({
          data: { status: 'notified' }
        });
      } catch (err) {
        console.error('发送通知失败', record._id, err);
      }
    }
  } catch (err) {
    console.error('查询记录失败', err);
  }
};
