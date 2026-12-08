const E = require('../config/emojis');
const { readdirSync } = require('fs');
const ascii = require('ascii-table');

let table = new ascii('Events').setJustify();
table.setHeading('Event Name', 'Loaded Status');

module.exports = (client27) => {
  const events = readdirSync('./events/').filter((file) => file.endsWith('.js'));
  for (const file of events) {
    try {
      console.log(`events loaded`)
      let pull = require(`../events/${file}`);
      if (pull.event && typeof pull.event !== 'string') {
        table.addRow(file, E.error);
        
        continue;
      }
      pull.event = pull.event || file.replace('.js', '');
      if (typeof pull.run !== 'function') {
        
        table.addRow(file, E.error);
        continue;
      }
      client27.on(pull.event, pull.run.bind(null, client27));
      
      table.addRow(file, E.check);
    } catch (error) {
      console.error(`Error loading event '${file}':`, error);
      table.addRow(file, E.error);
    }
  }
};

console.log(table.toString())