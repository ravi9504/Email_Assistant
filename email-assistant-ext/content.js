console.log("Email Writer Extension - Content Script Loaded");

function createAIButton(){
    const button= document.createElement('div');
    button.className='T-I-J-J5 ao0 v7 T-I-atl L3';
    button.style.marginRight='8px';
    button.innerHTML='AI Reply';
    button.setAttribute('role','button');
    button.setAttribute('data-tooltip','Generate AI Reply');
    return button;
}
function getEmailContent(){
    const selectors=[
        '.h7',
        '.a3s.aiL',
        'gmail_quote',
        '[role="presentation"]'
    ];
    for (const selector of selectors) {
        const content=document.querySelector(selector);
        if(content){
            return content.innerText.trim();
        }
        return '';
    }

}

function findComposeToolbar(){
    const selectors=[
        '.btC',
        '.aDh',
        '[role="toolbar"]',
        'gU.Up'
    ];
    for (const selector of selectors) {
        const toolbar=document.querySelector(selector);
        if(toolbar){
            return toolbar;
        }
        return null;
    }

}


function injectButton() {
    const existingButton= document.querySelector('.ai-reply-button');
    if (existingButton) {
        existingButton.remove();
    }
    const toolbar=findComposeToolbar();
    if (!toolbar) {
        console.log("Toolbar not found");
        return;
    }
    console.log("Toolbar found, creating AI button");
    const button= createAIButton();
    button.classList.add('ai-reply-button');

    const toneSelect = document.createElement('select');
    toneSelect.className = 'ai-tone-select';
    toneSelect.style.marginRight = '8px';
    toneSelect.style.padding = '2px';

    const tones = [
        { value: '', label: 'None' },
        { value: 'professional', label: 'Professional' },
        { value: 'casual', label: 'Casual' },
        { value: 'friendly', label: 'Friendly' }
    ];
     tones.forEach(tone => {
        const option = document.createElement('option');
        option.value = tone.value;
        option.textContent = tone.label;
        toneSelect.appendChild(option);
    });

    toolbar.insertBefore(toneSelect, toolbar.firstChild);
    toolbar.insertBefore(button, toneSelect.nextSibling);

    button.addEventListener('click',async()=>{
        try {
            button.innerHTML='Generating...';
            button.disabled=true;

            const emailContent=getEmailContent();

            const tone = toneSelect.value;

            const response =await fetch('http://localhost:8080/api/email/generate',{
                method:'POST',
                headers:{
                    'Content-Type':'application/json',
                },
                body:JSON.stringify({
                    emailContent:emailContent,
                    tone:tone
                })
            });
            if (!response.ok) {
                throw new error('API Request Failed');
            }

            const generatedReply=await response.text();
            const composeBox= document.querySelector('[role = "textbox"][g_editable="true"]')

            if (composeBox) {
                composeBox.focus();
                document.execCommand('insertText',false,generatedReply);
            }
            else{
                console.error('Compose box was not found');
            }
        } catch (error) {
            console.error(error);
            alert('Failed to generate reply');
        }
        finally{
            button.innerHTML='AI Reply';
            button.disabled=false;
        }
    });

    toolbar.insertBefore(button,toolbar.firstChild);

}
const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    const addedNodes = Array.from(mutation.addedNodes);
    const hasComposeElements = addedNodes.some(
      (node) =>
        node.nodeType === Node.ELEMENT_NODE &&
        (node.matches('.aDh, .btC, [role="dialog"]') ||
          node.querySelector('.aDh, .btC, [role="dialog"]'))
    );

    if (hasComposeElements) {
      console.log("Compose Window Detected");
      setTimeout(injectButton, 500);
    }
  }
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
});
