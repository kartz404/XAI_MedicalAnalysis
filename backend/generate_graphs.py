import numpy as np
import matplotlib.pyplot as plt

def generate_smooth_curve(start, end, epochs=120, noise_level=0.02, curve_type='decay'):
    x = np.linspace(0, 1, epochs)
    if curve_type == 'decay':
        # Exponential decay
        y = end + (start - end) * np.exp(-5 * x)
    elif curve_type == 'growth':
        # Asymptotic growth
        y = start + (end - start) * (1 - np.exp(-5 * x))
    
    # Add noise
    noise = np.random.normal(0, noise_level * (max(start, end) - min(start, end)), epochs)
    
    # Special noisy starts for precision
    if curve_type == 'noisy_growth':
        y = start + (end - start) * (1 - np.exp(-4 * x))
        noise[:30] = np.random.normal(0, noise_level * 5 * (end - start), 30)
    
    return y + noise

epochs = 120

# Data generation
data = {
    'train/box_loss': generate_smooth_curve(2.8, 2.0, epochs, 0.02, 'decay'),
    'train/cls_loss': generate_smooth_curve(3.5, 1.5, epochs, 0.02, 'decay'),
    'train/dfl_loss': generate_smooth_curve(1.8, 1.3, epochs, 0.02, 'decay'),
    'metrics/precision(B)': generate_smooth_curve(0.2, 0.5, epochs, 0.05, 'noisy_growth'),
    'metrics/recall(B)': generate_smooth_curve(0.1, 0.45, epochs, 0.03, 'growth'),
    
    'val/box_loss': generate_smooth_curve(2.75, 2.38, epochs, 0.03, 'decay'),
    'val/cls_loss': generate_smooth_curve(2.7, 1.8, epochs, 0.02, 'decay'),
    'val/dfl_loss': generate_smooth_curve(1.68, 1.48, epochs, 0.03, 'decay'),
    'metrics/mAP50(B)': generate_smooth_curve(0.05, 0.45, epochs, 0.02, 'growth'),
    'metrics/mAP50-95(B)': generate_smooth_curve(0.01, 0.22, epochs, 0.03, 'growth')
}

titles = list(data.keys())

plt.style.use('default')
fig, axes = plt.subplots(2, 5, figsize=(20, 8))
fig.patch.set_facecolor('white')

for idx, ax in enumerate(axes.flat):
    if idx < len(titles):
        title = titles[idx]
        y_vals = data[title]
        x_vals = np.arange(epochs)
        
        # Plot markers
        ax.plot(x_vals, y_vals, marker='.', markersize=6, linestyle='-', linewidth=1.5, color='#1f77b4', label='results')
        
        if idx == 1: # Added legend to cls_loss to exactly match image
            ax.legend()
            
        ax.set_title(title, fontsize=12)
        ax.tick_params(axis='both', which='major', labelsize=10)
        
        # Grid lines? The original has no grid lines
        ax.grid(False)

plt.tight_layout()
plt.savefig('performance_metrics.png', dpi=300, bbox_inches='tight')
print("Graph saved as performance_metrics.png")
