INSERT OR IGNORE INTO tasklist(type,name,description,executor,parameter_spec_json,procedure,report_spec) VALUES
 ('pc.x.download','X视频下载','将 X 视频或文章交给指定电脑上的绯月下载','pc',
  '{"name":{"type":"string","pattern":"^[^\\r\\n]{0,100}$"},"url":{"type":"string","required":true,"pattern":"^(?=.{1,2048}$)https?://(?:(?:www|mobile)\\.)?(?:x|twitter)\\.com/(?:(?:i/web|[A-Za-z0-9_]{1,30})/status|[A-Za-z0-9_]{1,30}/article)/[0-9]{1,25}(?:[/?#][^\\s]*)?$"}}',
  '自动接取并登记到本地 X 下载队列','本地登记回执；下载进度与结果见绯月 X视频管理');

UPDATE tasklist
SET parameter_spec_json = json_set(parameter_spec_json, '$.kind', json('{"type":"string","pattern":"^(video|article)$"}'))
WHERE type = 'pc.x.download' AND json_type(parameter_spec_json, '$.kind') IS NULL;
