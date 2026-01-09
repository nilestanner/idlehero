export class ActionLogUI {
    private container: HTMLElement;
    private logList: HTMLElement;

    constructor() {
        this.container = document.createElement('div');
        this.container.id = 'action-log';
        this.container.style.position = 'absolute';
        this.container.style.top = '10px';
        this.container.style.right = '10px';
        this.container.style.width = '300px';
        this.container.style.height = '400px';
        this.container.style.background = 'rgba(0, 0, 0, 0.8)';
        this.container.style.color = '#eee';
        this.container.style.fontFamily = 'monospace';
        this.container.style.padding = '10px';
        this.container.style.overflowY = 'auto';
        this.container.style.border = '1px solid #444';
        
        const title = document.createElement('h3');
        title.innerText = 'Hero Log';
        title.style.margin = '0 0 10px 0';
        title.style.borderBottom = '1px solid #666';
        this.container.appendChild(title);

        this.logList = document.createElement('div');
        this.container.appendChild(this.logList);

        document.body.appendChild(this.container);
    }

    log(message: string) {
        const entry = document.createElement('div');
        entry.innerText = `> ${message}`;
        entry.style.marginBottom = '5px';
        entry.style.fontSize = '14px';
        
        // Add timestamp or color based on content?
        if (message.includes('Attack')) entry.style.color = '#ff6666';
        if (message.includes('Loot')) entry.style.color = '#ffd700';
        if (message.includes('Camp')) entry.style.color = '#66ff66';

        this.logList.prepend(entry);

        // Limit history
        if (this.logList.children.length > 50) {
            this.logList.removeChild(this.logList.lastChild!);
        }
    }
}
